from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from uuid import UUID
from datetime import datetime, timezone, date
import random, string

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.pos import POSSession, SessionStatus
from app.models.order import Order, OrderItem, OrderStatus, OrderType, PaymentMethod, PaymentStatus
from app.models.product import Product
from app.models.inventory import Inventory, StockMovement, MovementType
from app.models.member import Member, MembershipStatus
from app.models.customer import Customer
from app.models.user import User
from app.models.company import Company
from app.models.accounting import JournalEntry, JournalLine, Account, AccountType
from app.schemas.order import OrderCreate, OrderResponse, OrderListResponse
from app.schemas.pos import POSSessionCreate, POSSessionResponse, POSSessionClose
from app.services.stock_service import deduct_order_stock
from app.models.coupon import Coupon
from app.api.endpoints.promotions import validate_coupon_code
from app.api.endpoints.customers import generate_customer_id

router = APIRouter(prefix="/pos", tags=["POS"])


def generate_order_number() -> str:
    ts = datetime.now().strftime("%y%m%d%H%M%S")
    rand = "".join(random.choices(string.ascii_uppercase + string.digits, k=3))
    return f"ORD-{ts}-{rand}"


def generate_session_number() -> str:
    ts = datetime.now().strftime("%y%m%d%H%M%S")
    return f"POS-{ts}"


async def post_sales_voucher(db: AsyncSession, order: Order, user_id) -> None:
    """Auto-create an accounting voucher (journal entry) for a completed POS sale.

    Debits Cash/Bank and credits Sales Revenue, then updates account balances.
    Best-effort: failures are logged but do not break the sale.
    """
    import logging
    logger = logging.getLogger("pos_erp.pos")

    company = (await db.execute(select(Company).where(Company.is_active == True).limit(1))).scalar_one_or_none()
    if not company:
        return

    cash = (await db.execute(select(Account).where(Account.code == "1000"))).scalar_one_or_none()
    bank = (await db.execute(select(Account).where(Account.code == "1100"))).scalar_one_or_none()
    ar = (await db.execute(select(Account).where(Account.code == "1200"))).scalar_one_or_none()
    sales = (await db.execute(select(Account).where(Account.code == "4000"))).scalar_one_or_none()
    if not sales:
        return

    is_credit = order.payment_method == PaymentMethod.MEMBER_CREDIT
    if is_credit:
        if not ar:
            return
        debit_account = ar
    else:
        if not cash:
            return
        debit_account = cash if order.payment_method in (PaymentMethod.CASH, None) else (bank or cash)

    entry = JournalEntry(
        entry_number=generate_order_number().replace("ORD", "JE"),
        entry_date=datetime.now(timezone.utc).date(),
        description=f"POS Sale {order.order_number}",
        company_id=company.id,
        reference_type="pos_order",
        reference_id=order.id,
        created_by=user_id,
    )
    db.add(entry)
    await db.flush()

    lines = [
        JournalLine(entry_id=entry.id, account_id=debit_account.id, debit=order.total_amount, description="Cash/Bank/Receivable received"),
        JournalLine(entry_id=entry.id, account_id=sales.id, credit=order.total_amount, description="Sales revenue"),
    ]
    for line in lines:
        db.add(line)
        acc = (await db.execute(select(Account).where(Account.id == line.account_id))).scalar_one()
        if acc.account_type in (AccountType.ASSET, AccountType.EXPENSE):
            acc.balance += line.debit - line.credit
        else:
            acc.balance += line.credit - line.debit
    await db.flush()


@router.post("/sessions", response_model=POSSessionResponse, status_code=201)
async def open_session(
    data: POSSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    session = POSSession(
        session_number=generate_session_number(),
        cashier_id=current_user.id,
        opening_balance=data.opening_balance,
    )
    db.add(session)
    await db.flush()
    await db.refresh(session)
    return session


@router.get("/sessions", response_model=list[POSSessionResponse])
async def list_sessions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    result = await db.execute(
        select(POSSession).order_by(POSSession.opened_at.desc()).limit(50)
    )
    return result.scalars().all()


@router.post("/sessions/{session_id}/close", response_model=POSSessionResponse)
async def close_session(
    session_id: str,
    data: POSSessionClose,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(select(POSSession).where(POSSession.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.status = SessionStatus.CLOSED
    session.closing_balance = data.closing_balance
    session.closed_at = datetime.now(timezone.utc)
    session.notes = data.notes

    await db.flush()
    await db.refresh(session)
    return session


@router.post("/orders", response_model=OrderResponse, status_code=201)
async def create_order(
    data: OrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    member = None
    if data.member_id:
        result = await db.execute(select(Member).where(Member.id == data.member_id))
        member = result.scalar_one_or_none()
        if not member:
            raise HTTPException(status_code=404, detail="Member not found")

    is_credit = data.payment_method == PaymentMethod.MEMBER_CREDIT

    # Every POS order must carry customer user info (verified member OR name+phone)
    has_member = member is not None and member.status == MembershipStatus.ACTIVE
    has_customer_info = bool((data.customer_name or "").strip()) and bool((data.customer_phone or "").strip())
    if not has_member and not has_customer_info:
        raise HTTPException(
            status_code=400,
            detail="Customer information is required for this order. Provide a customer name and phone (or select a verified member) before checkout.",
        )

    # Credit orders require a verified (active) member
    if is_credit:
        if not member:
            raise HTTPException(
                status_code=400,
                detail="Credit order requires a member. Select a verified member first.",
            )
        if member.status != MembershipStatus.ACTIVE:
            raise HTTPException(
                status_code=400,
                detail=f"Member '{member.full_name}' is not verified (status: {member.status.value}). Credit order cannot be confirmed.",
            )

    # Walk-in POS buyers are saved as Customers (deduplicated by unique phone),
    # NOT auto-created as Members. Membership facilities (member price, points,
    # credit, purchase history) are only granted to verified/active members.
    customer = None
    if not member and data.customer_phone:
        existing_customer = (
            await db.execute(select(Customer).where(Customer.phone == data.customer_phone))
        ).scalar_one_or_none()
        if existing_customer:
            customer = existing_customer
            if data.customer_name:
                customer.name = data.customer_name
            if data.customer_email:
                customer.email = data.customer_email
            if data.customer_address:
                customer.address = data.customer_address
            if data.customer_gender:
                customer.gender = data.customer_gender
        else:
            customer = Customer(
                customer_id=generate_customer_id(),
                name=data.customer_name or "Walk-in Customer",
                phone=data.customer_phone,
                email=data.customer_email,
                address=data.customer_address,
                birthday=data.customer_birthday,
                gender=data.customer_gender,
                notes=data.customer_notes,
            )
            db.add(customer)

    order = Order(
        order_number=generate_order_number(),
        order_type=data.order_type,
        created_by=current_user.id,
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        customer_email=data.customer_email,
        customer_address=data.customer_address,
        customer_birthday=data.customer_birthday,
        customer_gender=data.customer_gender,
        customer_notes=data.customer_notes,
        member_id=member.id if member else data.member_id,
        customer_id=customer.id if customer else None,
        notes=data.notes,
    )

    subtotal = 0.0
    total_discount = 0.0
    items_list = []

    for item_data in data.items:
        result = await db.execute(select(Product).where(Product.id == item_data.product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")

        unit_price = item_data.unit_price
        if item_data.is_member_price and member and member.status == MembershipStatus.ACTIVE:
            unit_price = product.member_price or product.selling_price

        discount_amt = unit_price * item_data.quantity * (item_data.discount_percent / 100)
        total_price = (unit_price * item_data.quantity) - discount_amt

        order_item = OrderItem(
            product_id=product.id,
            product_name=product.name,
            sku=product.sku,
            barcode=product.barcode,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            member_price=product.member_price if item_data.is_member_price else None,
            discount_percent=item_data.discount_percent,
            discount_amount=discount_amt,
            total_price=total_price,
            is_member_price=item_data.is_member_price,
        )
        items_list.append(order_item)
        subtotal += unit_price * item_data.quantity
        total_discount += discount_amt

    order.items = items_list
    order.subtotal = subtotal
    order.discount_amount = total_discount + (data.discount_amount or 0)
    order.tax_amount = data.tax_amount or 0.0
    order.delivery_charge = data.delivery_charge or 0.0
    order.total_amount = subtotal - order.discount_amount + order.tax_amount + order.delivery_charge

    if data.coupon_code:
        coupon_result = await validate_coupon_code(data.coupon_code, order.total_amount, db)
        if coupon_result:
            order.coupon_id = UUID(coupon_result["coupon_id"])
            order.coupon_code = coupon_result["code"]
            order.coupon_discount = coupon_result["discount_amount"]
            order.total_amount -= coupon_result["discount_amount"]
            coup_result = await db.execute(select(Coupon).where(Coupon.id == UUID(coupon_result["coupon_id"])))
            coup = coup_result.scalar_one_or_none()
            if coup:
                coup.used_count += 1

    order.payment_method = data.payment_method
    if is_credit:
        order.payment_status = PaymentStatus.PENDING
        order.paid_amount = 0.0
        order.change_amount = 0.0
    else:
        order.payment_status = PaymentStatus.PAID
        order.paid_amount = order.total_amount
        order.change_amount = data.cash_received - order.total_amount if data.cash_received is not None and data.payment_method == "cash" else 0.0
    order.status = OrderStatus.COMPLETED
    order.completed_at = datetime.now(timezone.utc)

    if member and member.status == MembershipStatus.ACTIVE:
        member.total_purchases += order.total_amount
        member.purchase_count += 1
        if is_credit:
            member.credit_balance += order.total_amount
        else:
            points = int(order.total_amount / 10)
            member.loyalty_points += points
            order.loyalty_points_earned = points

    if customer:
        customer.total_purchases += order.total_amount
        customer.purchase_count += 1

    db.add(order)
    await db.flush()
    await db.refresh(order)

    try:
        await deduct_order_stock(db, order, str(current_user.id))
    except Exception as exc:
        import logging
        logging.getLogger("pos_erp.pos").warning(f"Stock deduction failed: {exc}")

    try:
        await post_sales_voucher(db, order, current_user.id)
    except Exception as exc:
        import logging
        logging.getLogger("pos_erp.pos").warning(f"Sales voucher not posted: {exc}")

    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    )
    return result.scalar_one()


@router.get("/orders", response_model=OrderListResponse)
async def list_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: str = Query(None),
    search: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    query = select(Order).options(selectinload(Order.items))

    if status:
        query = query.where(Order.status == status)
    if search:
        query = query.where(
            or_(
                Order.order_number.ilike(f"%{search}%"),
                Order.customer_name.ilike(f"%{search}%"),
                Order.customer_phone.ilike(f"%{search}%"),
            )
        )
    if date_from:
        query = query.where(Order.created_at >= date_from)
    if date_to:
        query = query.where(Order.created_at <= date_to)

    total_query = select(func.count(Order.id))
    if query.whereclause is not None:
        total_query = total_query.where(query.whereclause)
    total = (await db.execute(total_query)).scalar()

    query = query.order_by(Order.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    orders = result.scalars().all()

    return OrderListResponse(items=orders, total=total or 0, page=page, size=size)


@router.get("/orders/held", response_model=list[dict])
async def list_held_orders(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items))
        .where(Order.status == OrderStatus.HOLD)
        .order_by(Order.created_at.desc()).limit(20)
    )
    return [
        {
            "id": str(o.id), "order_number": o.order_number,
            "customer_name": o.customer_name, "item_count": len(o.items),
            "total_amount": o.total_amount,
            "created_at": o.created_at.isoformat(),
            "items": [{
                "product_id": str(i.product_id), "product_name": i.product_name,
                "sku": i.sku, "quantity": i.quantity,
                "unit_price": i.unit_price, "discount_percent": i.discount_percent,
                "total_price": i.total_price, "is_member_price": i.is_member_price,
            } for i in o.items],
        }
        for o in result.scalars().all()
    ]


@router.get("/orders/hold")
async def list_held_orders_alt(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items))
        .where(Order.status == OrderStatus.HOLD)
        .order_by(Order.updated_at.asc())
    )
    orders = result.scalars().all()
    return [
        {
            "id": str(o.id),
            "order_number": o.order_number,
            "customer": o.customer_name or "Walk-in",
            "items": len(o.items),
            "total": o.total_amount,
            "held_at": str(o.updated_at),
            "elapsed_minutes": int((datetime.now(timezone.utc) - o.updated_at).total_seconds() / 60) if o.updated_at else 0,
        }
        for o in orders
    ]


@router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.get("/orders/{order_id}/boucher")
async def order_boucher(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    """Printable sales boucher/receipt for a POS order, including company logo and member reference."""
    result = await db.execute(
        select(Order).options(selectinload(Order.items), selectinload(Order.member)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    company = (await db.execute(select(Company).where(Company.is_active == True).limit(1))).scalar_one_or_none()

    member_ref = None
    if order.member:
        member_ref = {
            "id": str(order.member.id),
            "member_id": order.member.member_id,
            "membership_number": order.member.membership_number,
            "full_name": order.member.full_name,
            "phone": order.member.phone,
        }

    return {
        "order_number": order.order_number,
        "created_at": str(order.created_at),
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "member": member_ref,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "subtotal": float(order.subtotal),
        "discount_amount": float(order.discount_amount),
        "total_amount": float(order.total_amount),
        "paid_amount": float(order.paid_amount),
        "change_amount": float(order.change_amount),
        "items": [
            {
                "product_name": i.product_name,
                "sku": i.sku,
                "quantity": float(i.quantity),
                "unit_price": float(i.unit_price),
                "discount_percent": float(i.discount_percent),
                "total_price": float(i.total_price),
            }
            for i in order.items
        ],
        "company": {
            "name": company.name if company else None,
            "name_bn": company.name_bn if company else None,
            "address": company.address if company else None,
            "phone": company.phone if company else None,
            "logo_url": company.logo_url if company else None,
            "receipt_header": company.pos_receipt_header if company else None,
            "receipt_footer": company.pos_receipt_footer if company else None,
        },
    }


@router.get("/today/summary")
async def today_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    today_start = datetime.combine(date.today(), datetime.min.time()).replace(tzinfo=timezone.utc)

    today_orders = await db.execute(
        select(func.count(Order.id), func.coalesce(func.sum(Order.total_amount), 0))
        .where(Order.created_at >= today_start)
    )
    order_count, total_sales = today_orders.one()

    today_member_orders = await db.execute(
        select(func.count(Order.id))
        .where(Order.created_at >= today_start, Order.member_id.isnot(None))
    )
    member_count = today_member_orders.scalar()

    return {
        "total_sales": float(total_sales),
        "order_count": order_count,
        "member_orders": member_count,
        "average_order": float(total_sales) / order_count if order_count else 0,
    }


@router.post("/orders/{order_id}/hold")
async def hold_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status not in (OrderStatus.PENDING, OrderStatus.CONFIRMED):
        raise HTTPException(status_code=400, detail="Only pending/confirmed orders can be held")
    order.status = OrderStatus.HOLD
    await db.flush()
    return {"message": "Order placed on hold", "order_number": order.order_number}


@router.post("/orders/recall")
async def recall_held_orders(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items))
        .where(Order.status == OrderStatus.HOLD)
        .order_by(Order.updated_at.asc())
    )
    orders = result.scalars().all()
    return [
        {
            "id": str(o.id),
            "order_number": o.order_number,
            "customer_name": o.customer_name or "Walk-in",
            "items_count": len(o.items),
            "total_amount": o.total_amount,
            "held_since": str(o.updated_at),
            "minutes_on_hold": int((datetime.now(timezone.utc) - o.updated_at).total_seconds() / 60) if o.updated_at else 0,
        }
        for o in orders
    ]


@router.post("/orders/{order_id}/resume")
async def resume_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status != OrderStatus.HOLD:
        raise HTTPException(status_code=400, detail="Order is not on hold")
    order.status = OrderStatus.PENDING
    await db.flush()
    return {
        "id": str(order.id),
        "order_number": order.order_number,
        "status": order.status.value,
        "items": [
            {
                "product_id": str(item.product_id),
                "product_name": item.product_name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total_price": item.total_price,
            }
            for item in order.items
        ],
        "total_amount": order.total_amount,
        "customer_name": order.customer_name,
    }


@router.post("/orders/{order_id}/cancel")
async def cancel_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status in (OrderStatus.CANCELLED, OrderStatus.COMPLETED):
        raise HTTPException(status_code=400, detail=f"Order is already {order.status.value}")
    order.status = OrderStatus.CANCELLED

    # Restore stock for each item
    for item in order.items:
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
                reference_type="pos_cancel",
                reference_id=order.id,
                notes=f"Cancel {order.order_number} from POS ({item.product_name})",
                created_by=current_user.id,
            )
            db.add(movement)

    await db.flush()
    return {"message": "Order cancelled", "order_number": order.order_number}


@router.post("/orders/hold")
async def hold_order(
    data: OrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    order = Order(
        order_number=generate_order_number(),
        order_type=OrderType.POS,
        status=OrderStatus.HOLD,
        created_by=current_user.id,
        customer_name=data.customer_name or "Held Cart",
        customer_phone=data.customer_phone,
    )

    items_list = []
    for item_data in data.items:
        product = await db.execute(select(Product).where(Product.id == item_data.product_id))
        product_obj = product.scalar_one_or_none()
        if not product_obj:
            continue
        unit_price = item_data.unit_price
        discount_amt = unit_price * item_data.quantity * (item_data.discount_percent / 100)
        total_price = (unit_price * item_data.quantity) - discount_amt
        order_item = OrderItem(
            product_id=product_obj.id, product_name=product_obj.name,
            sku=product_obj.sku, barcode=product_obj.barcode,
            quantity=item_data.quantity, unit_price=unit_price,
            discount_percent=item_data.discount_percent,
            discount_amount=discount_amt, total_price=total_price,
            is_member_price=item_data.is_member_price,
        )
        items_list.append(order_item)

    order.items = items_list
    order.subtotal = sum(i.quantity * i.unit_price for i in items_list)
    order.total_amount = order.subtotal - sum(i.discount_amount for i in items_list)
    db.add(order)
    await db.flush()
    await db.refresh(order)
    return {"message": "Order held", "order_id": str(order.id), "order_number": order.order_number}


@router.delete("/orders/held/{order_id}")
async def delete_held_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order or order.status != OrderStatus.HOLD:
        raise HTTPException(status_code=404, detail="Held order not found")
    await db.delete(order)
    await db.flush()
    return {"message": "Held order deleted"}


@router.post("/split-payment/{order_id}")
async def split_payment(
    order_id: str,
    cash_amount: float = Query(0, ge=0),
    mobile_amount: float = Query(0, ge=0),
    card_amount: float = Query(0, ge=0),
    credit_amount: float = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    total_split = cash_amount + mobile_amount + card_amount + credit_amount
    if abs(total_split - order.total_amount) > 0.01:
        raise HTTPException(status_code=400, detail=f"Split total {total_split} does not match order total {order.total_amount}")

    from app.models.pos import POSPayment
    payment_methods = {
        "cash": cash_amount,
        "mobile_banking": mobile_amount,
        "card": card_amount,
        "member_credit": credit_amount,
    }
    payments = []
    for method, amount in payment_methods.items():
        if amount > 0:
            payment = POSPayment(
                session_id=None,
                order_id=order.id,
                payment_method=method,
                amount=amount,
            )
            db.add(payment)
            payments.append({"method": method, "amount": amount})

    order.payment_method = "split"
    order.payment_status = PaymentStatus.PAID
    order.paid_amount = total_split
    await db.flush()

    return {
        "message": "Split payment processed",
        "order_number": order.order_number,
        "total": order.total_amount,
        "payments": payments,
    }
