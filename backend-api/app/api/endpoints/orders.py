import logging
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone
from pydantic import BaseModel

from app.core.database import get_db
from app.core.audit import log_audit
from app.core.security import decode_token
from app.models.order import Order, OrderItem, OrderType, OrderStatus, PaymentMethod, PaymentStatus
from app.models.member import Member, MembershipStatus
from app.models.product import Product
from app.models.user import User
from app.models.audit_log import AuditAction
from app.schemas.order import OrderCreate, OrderResponse, OrderListResponse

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

    current_member.total_purchases += order.total_amount
    current_member.purchase_count += 1
    points = int(order.total_amount / 10)
    current_member.loyalty_points += points
    order.loyalty_points_earned = points

    db.add(order)
    await db.flush()
    await db.refresh(order)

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
    current_member.total_purchases -= order.total_amount
    current_member.purchase_count -= 1

    await log_audit(db, "order", order_id, AuditAction.CANCELLED, current_member.id,
                    {"order_number": order.order_number})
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
