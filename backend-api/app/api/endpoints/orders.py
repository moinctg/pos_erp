import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.audit import log_audit
from app.core.security import decode_token
from app.models.order import Order, OrderItem, OrderType, OrderStatus, PaymentMethod, PaymentStatus
from app.models.member import Member, MembershipStatus
from app.models.product import Product
from app.models.user import User
from app.models.inventory import Inventory, StockMovement, MovementType
from app.services.stock_service import deduct_order_stock
from app.models.accounting import JournalEntry, JournalLine, Account, AccountType
from app.models.company import Company
from app.models.audit_log import AuditAction
from app.schemas.order import OrderResponse, OrderListResponse

logger = logging.getLogger("pos_erp.orders")
router = APIRouter(prefix="/orders", tags=["Orders"])


class StorefrontOrderItem(BaseModel):
    product_id: str
    quantity: float
    unit_price: float


class StorefrontOrderCreate(BaseModel):
    items: list[StorefrontOrderItem]
    delivery_method: str = "pickup"
    delivery_address: str | None = None
    coupon_code: str | None = None
    notes: str | None = None


def generate_order_number() -> str:
    import random, string
    return "ORD" + datetime.now().strftime("%y%m%d") + "".join(random.choices(string.digits, k=4))


async def get_current_member(
    credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer()),
    db: AsyncSession = Depends(get_db),
):
    payload = decode_token(credentials.credentials)
    member_id = payload.get("sub")
    token_type = payload.get("type")
    if not member_id or token_type != "member":
        raise HTTPException(status_code=401, detail="Invalid member token")

    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member or member.status != MembershipStatus.ACTIVE:
        raise HTTPException(status_code=401, detail="Member not found or inactive")

    return member


@router.post("/", response_model=OrderResponse, status_code=201)
async def create_storefront_order(
    data: StorefrontOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    order = Order(
        order_number=generate_order_number(),
        order_type=OrderType.ONLINE,
        status=OrderStatus.PENDING,
        member_id=current_member.id,
        customer_name=current_member.full_name,
        customer_phone=current_member.phone,
        customer_address=data.delivery_address if data.delivery_method == "delivery" else None,
        delivery_charge=0.0,
        payment_method=PaymentMethod.MEMBER_CREDIT,
        payment_status=PaymentStatus.PENDING,
        created_by=None,
        notes=data.notes,
    )

    subtotal = 0.0
    items_list = []

    for item_data in data.items:
        result = await db.execute(select(Product).where(Product.id == item_data.product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")

        member_price = product.member_price or product.selling_price
        total_price = member_price * item_data.quantity

        order_item = OrderItem(
            product_id=product.id,
            product_name=product.name,
            sku=product.sku,
            barcode=product.barcode,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            member_price=member_price,
            total_price=total_price,
            is_member_price=True,
        )
        items_list.append(order_item)
        subtotal += total_price

    order.items = items_list
    order.subtotal = subtotal
    order.total_amount = subtotal

    if data.delivery_method == "delivery":
        order.order_type = OrderType.DELIVERY
        if subtotal < 1000:
            order.delivery_charge = 50 if subtotal < 500 else subtotal * 0.05
        order.total_amount = subtotal + order.delivery_charge

    if data.coupon_code:
        from app.api.endpoints.promotions import validate_coupon_code
        from app.models.coupon import Coupon
        from uuid import UUID
        coupon_result = await validate_coupon_code(data.coupon_code, order.total_amount, db)
        if coupon_result:
            order.coupon_id = UUID(coupon_result["coupon_id"])
            order.coupon_code = coupon_result["code"]
            order.coupon_discount = coupon_result["discount_amount"]
            order.total_amount -= coupon_result["discount_amount"]
            coup_r = await db.execute(select(Coupon).where(Coupon.id == UUID(coupon_result["coupon_id"])))
            coup = coup_r.scalar_one_or_none()
            if coup:
                coup.used_count += 1

    current_member.total_purchases += order.total_amount
    current_member.purchase_count += 1
    points = int(order.total_amount / 10)
    current_member.loyalty_points += points
    order.loyalty_points_earned = points

    db.add(order)
    await db.flush()
    await db.refresh(order)

    try:
        await deduct_order_stock(db, order, str(current_member.id))
    except Exception as exc:
        logger.warning(f"Stock deduction failed: {exc}")

    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    )
    return result.scalar_one()


@router.get("/", response_model=OrderListResponse)
async def list_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    query = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.member_id == current_member.id)
        .order_by(Order.created_at.desc())
    )
    total_query = select(func.count(Order.id)).where(Order.member_id == current_member.id)

    total = await db.execute(total_query)
    result = await db.execute(query.offset((page - 1) * size).limit(size))

    return OrderListResponse(
        items=result.scalars().all(),
        total=total.scalar(),
        page=page,
        size=size,
    )


@router.get("/track", response_model=OrderResponse)
async def track_order(
    order_number: str = Query(..., description="Order number"),
    phone: str = Query(..., description="Customer phone number used at checkout"),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.order_number == order_number, Order.customer_phone == phone)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order_id, Order.member_id == current_member.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/{order_id}/cancel", status_code=200)
async def cancel_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order_id, Order.member_id == current_member.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.status.value not in ("pending", "confirmed"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel order in status: {order.status.value}")

    order.status = OrderStatus.CANCELLED
    current_member.total_purchases = max(0, current_member.total_purchases - order.total_amount)
    current_member.purchase_count = max(0, current_member.purchase_count - 1)
    current_member.loyalty_points = max(0, current_member.loyalty_points - (order.loyalty_points_earned or 0))

    for item in order.items:
        if not item.product_id:
            continue
        inv_result = await db.execute(
            select(Inventory).where(Inventory.product_id == item.product_id).limit(1)
        )
        inv = inv_result.scalar_one_or_none()
        if inv:
            inv.quantity += item.quantity
            inv.available_quantity += item.quantity

            movement = StockMovement(
                product_id=item.product_id,
                warehouse_id=inv.warehouse_id,
                movement_type=MovementType.RETURN,
                quantity=item.quantity,
                reference_type="order_cancel",
                reference_id=order.id,
                notes=f"Cancel {order.order_number} (item: {item.product_name})",
                created_by=None,
            )
            db.add(movement)

    await log_audit(db, AuditAction.UPDATE, "order", resource_id=order_id,
                    details={"action": "cancel", "order_number": order.order_number},
                    user_id=str(current_member.id), username=current_member.full_name)
    await db.flush()
    return {"message": "Order cancelled", "order_id": order_id, "status": "cancelled"}


@router.post("/{order_id}/reorder", status_code=200)
async def reorder(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order_id, Order.member_id == current_member.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    items_data = [{"product_id": str(item.product_id), "quantity": item.quantity, "unit_price": item.member_price or item.unit_price} for item in order.items]

    new_order = Order(
        order_number=generate_order_number(),
        order_type=order.order_type,
        status=OrderStatus.PENDING,
        member_id=current_member.id,
        customer_name=current_member.full_name,
        customer_phone=current_member.phone,
        customer_address=order.customer_address,
        delivery_charge=order.delivery_charge if order.order_type == OrderType.DELIVERY else 0.0,
        payment_method=order.payment_method,
        payment_status=PaymentStatus.PENDING,
        created_by=None,
        notes=f"Re-order from {order.order_number}",
    )

    subtotal = 0.0
    items_list = []
    for item_data in items_data:
        prod_result = await db.execute(select(Product).where(Product.id == item_data["product_id"]))
        product = prod_result.scalar_one_or_none()
        if not product:
            continue

        price = product.member_price or product.selling_price
        total_price = price * item_data["quantity"]

        order_item = OrderItem(
            product_id=product.id,
            product_name=product.name,
            sku=product.sku,
            barcode=product.barcode,
            quantity=item_data["quantity"],
            unit_price=item_data["unit_price"],
            member_price=price,
            total_price=total_price,
            is_member_price=True,
        )
        items_list.append(order_item)
        subtotal += total_price

    new_order.items = items_list
    new_order.subtotal = subtotal
    new_order.total_amount = subtotal + new_order.delivery_charge

    current_member.total_purchases += new_order.total_amount
    current_member.purchase_count += 1
    current_member.loyalty_points += int(new_order.total_amount / 10)
    new_order.loyalty_points_earned = int(new_order.total_amount / 10)

    db.add(new_order)
    await db.flush()
    await db.refresh(new_order)

    return {
        "message": "Re-order placed successfully",
        "order_id": str(new_order.id),
        "order_number": new_order.order_number,
    }


@router.post("/{order_id}/refund", status_code=200)
async def refund_order(
    order_id: str,
    reason: str = Query("Customer requested refund"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    refundable_statuses = {"completed", "delivered", "paid"}
    if order.status.value not in refundable_statuses and order.payment_status.value != "paid":
        raise HTTPException(
            status_code=400,
            detail=f"Cannot refund order in status: {order.status.value} / payment: {order.payment_status.value}",
        )

    order.status = OrderStatus.CANCELLED
    order.payment_status = PaymentStatus.REFUNDED

    for item in order.items:
        if not item.product_id:
            continue
        inv_result = await db.execute(
            select(Inventory).where(
                Inventory.product_id == item.product_id,
                Inventory.warehouse_id == select(func.min(Inventory.warehouse_id)).where(
                    Inventory.product_id == item.product_id
                ).scalar_subquery()
            )
        )
        inv = inv_result.scalar_one_or_none()
        if not inv:
            inv_result = await db.execute(select(Inventory).where(Inventory.product_id == item.product_id))
            inv = inv_result.scalar_one_or_none()

        if inv:
            inv.quantity += item.quantity
            inv.available_quantity += item.quantity

        movement = StockMovement(
            product_id=item.product_id,
            warehouse_id=inv.warehouse_id if inv else None,
            movement_type=MovementType.RETURN,
            quantity=item.quantity,
            reference_type="order_refund",
            reference_id=order.id,
            notes=f"Refund: {reason} (item: {item.product_name})",
            created_by=current_user.id,
        )
        db.add(movement)

    member_id = order.member_id
    if member_id:
        member_result = await db.execute(select(Member).where(Member.id == member_id))
        member = member_result.scalar_one_or_none()
        if member:
            member.total_purchases = max(0, member.total_purchases - order.total_amount)
            member.purchase_count = max(0, member.purchase_count - 1)
            member.loyalty_points = max(0, member.loyalty_points - (order.loyalty_points_earned or 0))

    try:
        company = (await db.execute(select(Company).where(Company.is_active == True).limit(1))).scalar_one_or_none()
        if company:
            sales = (await db.execute(select(Account).where(Account.code == "4000"))).scalar_one_or_none()
            cash = (await db.execute(select(Account).where(Account.code == "1000"))).scalar_one_or_none()
            if sales and cash:
                entry = JournalEntry(
                    entry_number=f"RF-{order.order_number}",
                    entry_date=datetime.now(timezone.utc).date(),
                    description=f"Refund: {order.order_number} - {reason}",
                    company_id=company.id,
                    reference_type="order_refund",
                    reference_id=order.id,
                    created_by=current_user.id,
                )
                db.add(entry)
                await db.flush()

                lines = [
                    JournalLine(entry_id=entry.id, account_id=sales.id, debit=order.total_amount, description="Sales reversal"),
                    JournalLine(entry_id=entry.id, account_id=cash.id, credit=order.total_amount, description="Cash refund"),
                ]
                for line in lines:
                    db.add(line)
                    acc = (await db.execute(select(Account).where(Account.id == line.account_id))).scalar_one()
                    if acc.account_type in (AccountType.ASSET, AccountType.EXPENSE):
                        acc.balance += line.debit - line.credit
                    else:
                        acc.balance += line.credit - line.debit
    except Exception:
        logger.warning(f"Failed to create refund journal entry for order {order.order_number}", exc_info=True)

    await log_audit(db, AuditAction.UPDATED, "order", resource_id=order_id,
                    details={
                        "action": "refund",
                        "order_number": order.order_number,
                        "reason": reason,
                        "amount": order.total_amount,
                    },
                    user_id=str(current_user.id), username=current_user.username)
    await db.flush()
    return {
        "message": "Order refunded successfully",
        "order_id": order_id,
        "order_number": order.order_number,
        "refund_amount": order.total_amount,
        "status": "refunded",
    }
