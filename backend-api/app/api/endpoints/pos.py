from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from uuid import uuid4
from datetime import datetime, timezone, date
import random, string

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.pos import POSSession, SessionStatus
from app.models.order import Order, OrderItem, OrderStatus, OrderType, PaymentMethod, PaymentStatus
from app.models.product import Product
from app.models.member import Member
from app.models.user import User
from app.schemas.order import OrderCreate, OrderResponse, OrderListResponse, OrderItemCreate
from app.schemas.pos import POSSessionCreate, POSSessionResponse, POSSessionClose

router = APIRouter(prefix="/pos", tags=["POS"])


def generate_order_number() -> str:
    ts = datetime.now().strftime("%y%m%d%H%M%S")
    rand = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"ORD-{ts}-{rand}"


def generate_session_number() -> str:
    ts = datetime.now().strftime("%y%m%d%H%M%S")
    return f"POS-{ts}"


@router.post("/sessions", response_model=POSSessionResponse, status_code=201)
async def open_session(
    data: POSSessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
):
    member = None
    if data.member_id:
        result = await db.execute(select(Member).where(Member.id == data.member_id))
        member = result.scalar_one_or_none()
        if not member:
            raise HTTPException(status_code=404, detail="Member not found")

    order = Order(
        order_number=generate_order_number(),
        order_type=data.order_type,
        created_by=current_user.id,
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        member_id=data.member_id,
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
        if item_data.is_member_price and member:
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
    order.discount_amount = total_discount
    order.total_amount = subtotal - total_discount
    order.payment_method = data.payment_method
    order.payment_status = PaymentStatus.PAID
    order.paid_amount = order.total_amount
    order.status = OrderStatus.COMPLETED
    order.completed_at = datetime.now(timezone.utc)

    if member:
        member.total_purchases += order.total_amount
        member.purchase_count += 1
        points = int(order.total_amount / 10)
        member.loyalty_points += points
        order.loyalty_points_earned = points

    db.add(order)
    await db.flush()
    await db.refresh(order)

    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    )
    return result.scalar_one()


@router.get("/orders", response_model=OrderListResponse)
async def list_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Order).options(selectinload(Order.items))

    if status:
        query = query.where(Order.status == status)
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


@router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Order).options(selectinload(Order.items)).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.get("/today/summary")
async def today_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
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


@router.get("/orders/hold")
async def list_held_orders(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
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


@router.post("/split-payment/{order_id}")
async def split_payment(
    order_id: str,
    cash_amount: float = Query(0, ge=0),
    mobile_amount: float = Query(0, ge=0),
    card_amount: float = Query(0, ge=0),
    credit_amount: float = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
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
