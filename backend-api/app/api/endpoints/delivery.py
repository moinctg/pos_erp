from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, or_
from uuid import uuid4
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.order import Order, OrderItem, OrderStatus, OrderType, PaymentMethod, PaymentStatus
from app.models.user import User, UserRole
from app.schemas.delivery import (
    DeliveryAssignRequest, DeliveryStatusUpdate,
    DeliveryChargeRequest, DeliveryChargeResponse,
    DeliveryOrderResponse, DeliveryBoyResponse,
)

router = APIRouter(prefix="/delivery", tags=["Delivery"])


def calculate_delivery_charge(distance_km: float, order_amount: float, area: str = None) -> dict:
    base_charge = 30.0
    distance_rate = 10.0
    if order_amount >= 1000:
        base_charge = 0
    elif order_amount >= 500:
        base_charge = 15

    distance_charge = distance_km * distance_rate
    total = base_charge + distance_charge

    return {
        "base_charge": base_charge,
        "distance_charge": round(distance_charge, 2),
        "total_charge": round(total, 2),
    }


@router.get("/boys", response_model=list[DeliveryBoyResponse])
async def list_delivery_boys(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(User).where(
            User.role == UserRole.DELIVERY,
            User.is_active == True,
        )
    )
    boys = result.scalars().all()

    response = []
    for boy in boys:
        active = await db.execute(
            select(func.count(Order.id)).where(
                Order.delivery_boy_id == boy.id,
                Order.status.in_(["packing", "delivering"]),
            )
        )
        total = await db.execute(
            select(func.count(Order.id)).where(
                Order.delivery_boy_id == boy.id,
            )
        )
        response.append(DeliveryBoyResponse(
            id=boy.id,
            full_name=boy.full_name,
            phone=boy.phone,
            active_deliveries=active.scalar(),
            total_deliveries=total.scalar(),
            is_available=active.scalar() < 5,
        ))

    return response


@router.get("/orders", response_model=list[DeliveryOrderResponse])
async def list_delivery_orders(
    status: str = Query(None),
    delivery_boy_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = text("""
        SELECT o.id, o.order_number, o.customer_name, o.customer_phone,
               o.customer_address, o.total_amount, o.delivery_charge,
               o.status::text, o.payment_method::text,
               o.delivery_boy_id, u.full_name as delivery_boy_name,
               o.created_at, o.completed_at
        FROM orders o
        LEFT JOIN users u ON o.delivery_boy_id = u.id
        WHERE o.order_type = 'delivery'
    """)
    params = {}

    if status:
        query = text(str(query) + " AND o.status = :status")
        params["status"] = status
    if delivery_boy_id:
        query = text(str(query) + " AND o.delivery_boy_id = :dbid")
        params["dbid"] = delivery_boy_id

    if current_user.role == UserRole.DELIVERY:
        query = text(str(query) + " AND (o.delivery_boy_id = :uid OR o.delivery_boy_id IS NULL)")
        params["uid"] = current_user.id

    query = text(str(query) + " ORDER BY o.created_at DESC LIMIT 50")

    result = await db.execute(query, params)
    rows = result.fetchall()

    orders = []
    for row in rows:
        items_result = await db.execute(
            text("SELECT product_name, quantity, total_price FROM order_items WHERE order_id = :oid"),
            {"oid": row[0]},
        )
        items = [{"product_name": r[0], "quantity": float(r[1]), "total_price": float(r[2])} for r in items_result.fetchall()]

        orders.append(DeliveryOrderResponse(
            id=row[0], order_number=row[1], customer_name=row[2],
            customer_phone=row[3], customer_address=row[4],
            total_amount=float(row[5]), delivery_charge=float(row[6] or 0),
            status=row[7], payment_method=row[8],
            delivery_boy_id=row[9], delivery_boy_name=row[10],
            created_at=row[11], delivered_at=row[12], items=items,
        ))

    return orders


@router.post("/assign")
async def assign_delivery(
    data: DeliveryAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Order).where(Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    boy = await db.execute(select(User).where(User.id == data.delivery_boy_id, User.role == UserRole.DELIVERY))
    if not boy.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Delivery boy not found")

    order.delivery_boy_id = data.delivery_boy_id
    order.status = OrderStatus.PACKING
    await db.flush()

    return {"message": f"Order {order.order_number} assigned to delivery boy", "order_id": str(order.id)}


@router.post("/status")
async def update_delivery_status(
    data: DeliveryStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Order).where(Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    valid_transitions = {
        OrderStatus.PACKING: OrderStatus.DELIVERING,
        OrderStatus.DELIVERING: OrderStatus.DELIVERED,
        OrderStatus.DELIVERED: OrderStatus.COMPLETED,
    }

    try:
        new_status = OrderStatus(data.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")

    if new_status not in valid_transitions.values():
        raise HTTPException(status_code=400, detail=f"Cannot transition to {data.status}")

    order.status = new_status
    if new_status == OrderStatus.DELIVERED:
        order.completed_at = datetime.now(timezone.utc)
        order.payment_status = PaymentStatus.PAID

    await db.flush()
    return {"message": f"Order status updated to {data.status}", "order_number": order.order_number}


@router.post("/calculate-charge", response_model=DeliveryChargeResponse)
async def calculate_charge(
    data: DeliveryChargeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = calculate_delivery_charge(data.distance_km, data.order_amount, data.area)
    return DeliveryChargeResponse(**result)


@router.get("/my-deliveries", response_model=list[DeliveryOrderResponse])
async def my_deliveries(
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = text("""
        SELECT o.id, o.order_number, o.customer_name, o.customer_phone,
               o.customer_address, o.total_amount, o.delivery_charge,
               o.status::text, o.payment_method::text,
               o.delivery_boy_id, u.full_name as delivery_boy_name,
               o.created_at, o.completed_at
        FROM orders o
        LEFT JOIN users u ON o.delivery_boy_id = u.id
        WHERE o.delivery_boy_id = :uid
    """)
    params = {"uid": current_user.id}

    if status:
        query = text(str(query) + " AND o.status = :status")
        params["status"] = status

    query = text(str(query) + " ORDER BY o.created_at DESC")

    result = await db.execute(query, params)
    rows = result.fetchall()

    orders = []
    for row in rows:
        items_result = await db.execute(
            text("SELECT product_name, quantity, total_price FROM order_items WHERE order_id = :oid"),
            {"oid": row[0]},
        )
        items = [{"product_name": r[0], "quantity": float(r[1]), "total_price": float(r[2])} for r in items_result.fetchall()]

        orders.append(DeliveryOrderResponse(
            id=row[0], order_number=row[1], customer_name=row[2],
            customer_phone=row[3], customer_address=row[4],
            total_amount=float(row[5]), delivery_charge=float(row[6] or 0),
            status=row[7], payment_method=row[8],
            delivery_boy_id=row[9], delivery_boy_name=row[10],
            created_at=row[11], delivered_at=row[12], items=items,
        ))

    return orders


@router.get("/dashboard")
async def delivery_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pending = await db.execute(
        text("SELECT COUNT(*) FROM orders WHERE order_type = 'delivery' AND status = 'pending'")
    )
    packing = await db.execute(
        text("SELECT COUNT(*) FROM orders WHERE order_type = 'delivery' AND status = 'packing'")
    )
    delivering = await db.execute(
        text("SELECT COUNT(*) FROM orders WHERE order_type = 'delivery' AND status = 'delivering'")
    )
    delivered_today = await db.execute(
        text("SELECT COUNT(*) FROM orders WHERE order_type = 'delivery' AND status = 'delivered' AND completed_at >= CURRENT_DATE")
    )
    total_delivery_boys = await db.execute(
        text("SELECT COUNT(*) FROM users WHERE role = 'delivery' AND is_active = TRUE")
    )

    return {
        "pending": pending.scalar(),
        "packing": packing.scalar(),
        "delivering": delivering.scalar(),
        "delivered_today": delivered_today.scalar(),
        "total_delivery_boys": total_delivery_boys.scalar(),
    }
