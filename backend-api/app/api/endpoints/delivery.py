from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.order import Order, OrderStatus, PaymentStatus
from app.models.user import User, UserRole
from app.models.delivery import DeliveryZone, DeliveryStatusLog
from app.schemas.delivery import (
    DeliveryAssignRequest, BatchAssignRequest, DeliveryStatusUpdate,
    DeliveryChargeRequest, DeliveryChargeResponse,
    DeliveryOrderResponse, DeliveryBoyResponse,
    DeliveryZoneCreate, DeliveryZoneUpdate, DeliveryZoneResponse,
    DeliveryTrackingResponse,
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


def add_tracking_entry(db: AsyncSession, order_id: str, status: str, notes: str | None, user_id: str | None):
    entry = DeliveryStatusLog(
        order_id=order_id,
        status=status,
        notes=notes,
        created_by=user_id,
    )
    db.add(entry)


async def order_to_response(db: AsyncSession, row: tuple) -> DeliveryOrderResponse:
    items_result = await db.execute(
        text("SELECT product_name, quantity, total_price FROM order_items WHERE order_id = :oid"),
        {"oid": row[0]},
    )
    items = [{"product_name": r[0], "quantity": float(r[1]), "total_price": float(r[2])} for r in items_result.fetchall()]

    return DeliveryOrderResponse(
        id=row[0], order_number=row[1], customer_name=row[2],
        customer_phone=row[3], customer_address=row[4],
        total_amount=float(row[5]), delivery_charge=float(row[6] or 0),
        status=row[7], payment_method=row[8],
        delivery_boy_id=row[9], delivery_boy_name=row[10],
        delivery_zone_id=row[11] if len(row) > 11 else None,
        recipient_name=row[12] if len(row) > 12 else None,
        delivery_notes=row[13] if len(row) > 13 else None,
        created_at=row[14] if len(row) > 14 else row[11],
        delivered_at=row[15] if len(row) > 15 else None,
        items=items,
    )


# ─── Delivery Zones ────────────────────────────────────────


@router.get("/zones", response_model=list[DeliveryZoneResponse])
async def list_zones(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(DeliveryZone).order_by(DeliveryZone.name))
    return result.scalars().all()


@router.post("/zones", response_model=DeliveryZoneResponse, status_code=201)
async def create_zone(
    data: DeliveryZoneCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = await db.execute(select(DeliveryZone).where(DeliveryZone.name == data.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Zone already exists")

    zone = DeliveryZone(**data.model_dump())
    db.add(zone)
    await db.flush()
    await db.refresh(zone)
    return zone


@router.put("/zones/{zone_id}", response_model=DeliveryZoneResponse)
async def update_zone(
    zone_id: str,
    data: DeliveryZoneUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(DeliveryZone).where(DeliveryZone.id == zone_id))
    zone = result.scalar_one_or_none()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(zone, field, value)
    await db.flush()
    await db.refresh(zone)
    return zone


@router.delete("/zones/{zone_id}")
async def delete_zone(
    zone_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(DeliveryZone).where(DeliveryZone.id == zone_id))
    zone = result.scalar_one_or_none()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    await db.delete(zone)
    await db.flush()
    return {"message": "Zone deleted"}


@router.post("/calculate-charge", response_model=DeliveryChargeResponse)
async def calculate_charge(
    data: DeliveryChargeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # If area/zone specified, use zone pricing
    if data.area:
        zone_result = await db.execute(
            select(DeliveryZone).where(
                DeliveryZone.name.ilike(f"%{data.area}%"),
                DeliveryZone.is_active == True,
            ).limit(1)
        )
        zone = zone_result.scalar_one_or_none()
        if zone:
            base = zone.base_charge if data.order_amount < zone.min_order_free_delivery else 0
            distance_charge = data.distance_km * zone.per_km_rate
            return DeliveryChargeResponse(
                base_charge=base,
                distance_charge=round(distance_charge, 2),
                total_charge=round(base + distance_charge, 2),
            )

    result = calculate_delivery_charge(data.distance_km, data.order_amount, data.area)
    return DeliveryChargeResponse(**result)


# ─── Delivery Boys ──────────────────────────────────────────


@router.get("/boys", response_model=list[DeliveryBoyResponse])
async def list_delivery_boys(
    all_users: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(User).where(User.role == UserRole.DELIVERY)
    if not all_users:
        query = query.where(User.is_active == True)

    result = await db.execute(query)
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
        delivered_today = await db.execute(
            select(func.count(Order.id)).where(
                Order.delivery_boy_id == boy.id,
                Order.status == OrderStatus.DELIVERED,
                func.date(Order.completed_at) == func.current_date(),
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


# ─── Delivery Orders ────────────────────────────────────────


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
               o.delivery_zone_id, o.recipient_name, o.delivery_notes,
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
        orders.append(await order_to_response(db, row))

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
    add_tracking_entry(db, data.order_id, "assigned", f"Assigned to {boy.scalar_one().full_name}", str(current_user.id))
    await db.flush()

    return {"message": f"Order {order.order_number} assigned", "order_id": str(order.id)}


@router.post("/batch-assign")
async def batch_assign(
    data: BatchAssignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    boy = await db.execute(select(User).where(User.id == data.delivery_boy_id, User.role == UserRole.DELIVERY))
    boy_obj = boy.scalar_one_or_none()
    if not boy_obj:
        raise HTTPException(status_code=404, detail="Delivery boy not found")

    assigned = []
    for oid in data.order_ids:
        result = await db.execute(select(Order).where(Order.id == oid))
        order = result.scalar_one_or_none()
        if not order:
            continue
        if order.delivery_boy_id:
            continue

        order.delivery_boy_id = data.delivery_boy_id
        order.status = OrderStatus.PACKING
        add_tracking_entry(db, oid, "assigned", f"Batch assigned to {boy_obj.full_name}", str(current_user.id))
        assigned.append(order.order_number)

    await db.flush()
    return {"message": f"Assigned {len(assigned)} orders", "orders": assigned}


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

    try:
        new_status = OrderStatus(data.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")

    order.status = new_status

    # Set POD fields when delivered
    if new_status == OrderStatus.DELIVERED:
        order.completed_at = datetime.now(timezone.utc)
        order.payment_status = PaymentStatus.PAID
        if data.recipient_name:
            order.recipient_name = data.recipient_name
        if data.delivery_notes:
            order.delivery_notes = data.delivery_notes
        if data.pod_data:
            order.pod_data = data.pod_data

    add_tracking_entry(db, data.order_id, data.status, data.notes or data.status, str(current_user.id))
    await db.flush()

    return {"message": f"Order status updated to {data.status}", "order_number": order.order_number}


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
               o.delivery_zone_id, o.recipient_name, o.delivery_notes,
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
        orders.append(await order_to_response(db, row))

    return orders


@router.get("/tracking/{order_id}", response_model=list[DeliveryTrackingResponse])
async def get_delivery_tracking(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(DeliveryStatusLog).where(DeliveryStatusLog.order_id == order_id)
        .order_by(DeliveryStatusLog.created_at.asc())
    )
    return result.scalars().all()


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

    total_delivered = await db.execute(
        text("SELECT COUNT(*) FROM orders WHERE order_type = 'delivery' AND status = 'delivered'")
    )
    total_orders = await db.execute(
        text("SELECT COUNT(*) FROM orders WHERE order_type = 'delivery'")
    )
    success_rate = (total_delivered.scalar() / total_orders.scalar() * 100) if total_orders.scalar() > 0 else 0

    avg_time = await db.execute(
        text("""
            SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (completed_at - created_at)) / 60), 0)
            FROM orders
            WHERE order_type = 'delivery' AND status = 'delivered' AND completed_at IS NOT NULL
        """)
    )

    return {
        "pending": pending.scalar(),
        "packing": packing.scalar(),
        "delivering": delivering.scalar(),
        "delivered_today": delivered_today.scalar(),
        "total_delivery_boys": total_delivery_boys.scalar(),
        "success_rate": round(success_rate, 1),
        "avg_delivery_time_mins": round(avg_time.scalar(), 1),
        "total_delivered": total_delivered.scalar(),
    }
