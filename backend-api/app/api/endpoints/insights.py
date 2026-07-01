from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timezone, timedelta

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.member import Member
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.user import User

router = APIRouter(prefix="/insights", tags=["Insights"])


@router.get("/customer-360/{member_id}")
async def customer_360(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = await db.execute(
        select(Member).where(Member.id == member_id)
    )
    member = member.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    orders = await db.execute(
        select(Order).where(Order.member_id == member_id).order_by(Order.created_at.desc()).limit(20)
    )
    orders = orders.scalars().all()

    total_spent = await db.execute(
        select(func.sum(Order.total_amount)).where(Order.member_id == member_id)
    )

    from app.models.notification import Notification
    notifications = await db.execute(
        select(Notification).where(Notification.recipient == member.phone).order_by(Notification.created_at.desc()).limit(10)
    )

    from app.models.member import MemberContribution
    contributions = await db.execute(
        select(MemberContribution).where(MemberContribution.member_id == member_id).order_by(MemberContribution.paid_at.desc()).limit(10)
    )

    from app.models.loyalty import LoyaltyTransaction
    loyalty = await db.execute(
        select(LoyaltyTransaction).where(LoyaltyTransaction.member_id == member_id).order_by(LoyaltyTransaction.created_at.desc()).limit(10)
    )

    return {
        "member": {
            "id": str(member.id),
            "name": member.full_name,
            "phone": member.phone,
            "email": member.email,
            "status": member.status.value,
            "credit_limit": member.credit_limit,
            "loyalty_points": member.loyalty_points,
            "total_purchases": member.total_purchases,
            "purchase_count": member.purchase_count,
            "total_contribution": member.total_contribution,
            "joined": str(member.created_at),
        },
        "total_spent": float(total_spent.scalar() or 0),
        "recent_orders": [
            {"id": str(o.id), "order_number": o.order_number, "status": o.status.value,
             "total": o.total_amount, "date": str(o.created_at), "items_count": len(o.items)}
            for o in orders
        ],
        "recent_notifications": [
            {"type": n.type.value, "message": n.message[:100], "sent_at": str(n.sent_at), "status": n.status.value if hasattr(n, 'status') else 'sent'}
            for n in notifications.scalars().all()
        ],
        "contributions": [
            {"amount": c.amount, "month": c.month, "year": c.year, "paid_at": str(c.paid_at)}
            for c in contributions.scalars().all()
        ],
        "loyalty_history": [
            {"points": t.points, "type": t.type, "date": str(t.created_at)}
            for t in loyalty.scalars().all()
        ],
    }


@router.get("/recommendations/{member_id}")
async def product_recommendations(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recent = await db.execute(
        text("""
            SELECT oi.product_id, COUNT(*) as freq
            FROM order_items oi
            JOIN orders o ON o.id = oi.order_id
            WHERE o.member_id = :mid
            GROUP BY oi.product_id
            ORDER BY freq DESC
            LIMIT 5
        """),
        {"mid": member_id},
    )
    bought_ids = [r[0] for r in recent.fetchall()]

    if not bought_ids:
        popular = await db.execute(
            select(Product).where(Product.is_active == True).order_by(Product.id).limit(12)
        )
        return [{"id": str(p.id), "name": p.name, "selling_price": p.selling_price, "member_price": p.member_price}
                for p in popular.scalars().all()]

    result = await db.execute(
        select(Product).where(Product.is_active == True, Product.id.notin_(bought_ids)).limit(12)
    )
    return [{"id": str(p.id), "name": p.name, "selling_price": p.selling_price, "member_price": p.member_price}
            for p in result.scalars().all()]


@router.get("/dynamic-pricing/{product_id}")
async def dynamic_pricing(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.order import OrderItem, Order
    from datetime import datetime, timedelta

    product = await db.execute(select(Product).where(Product.id == product_id))
    product = product.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    sales_7d = await db.execute(
        select(func.sum(OrderItem.quantity))
        .select_from(OrderItem)
        .join(Order)
        .where(
            OrderItem.product_id == product_id,
            Order.created_at >= datetime.now(timezone.utc) - timedelta(days=7),
        )
    )
    sales_30d = await db.execute(
        select(func.sum(OrderItem.quantity))
        .select_from(OrderItem)
        .join(Order)
        .where(
            OrderItem.product_id == product_id,
            Order.created_at >= datetime.now(timezone.utc) - timedelta(days=30),
        )
    )
    qty_7d = float(sales_7d.scalar() or 0)
    qty_30d = float(sales_30d.scalar() or 0)

    inventory = await db.execute(
        select(func.sum(Inventory.available_quantity))
        .where(Inventory.product_id == product_id)
    )
    stock = float(inventory.scalar() or 0)

    demand_ratio = (qty_7d / 7) / max((qty_30d / 30), 0.01) if qty_30d > 0 else 1.0
    stock_ratio = stock / max(qty_30d / 30, 1)

    multiplier = 1.0
    if demand_ratio > 1.5 and stock_ratio < 0.5:
        multiplier = 1.15
    elif demand_ratio < 0.5 and stock_ratio > 2:
        multiplier = 0.85
    elif demand_ratio > 1.2:
        multiplier = 1.05
    elif demand_ratio < 0.8:
        multiplier = 0.95

    return {
        "product_id": product_id,
        "product_name": product.name,
        "current_price": product.selling_price,
        "member_price": product.member_price,
        "suggested_price": round(product.selling_price * multiplier, 2),
        "suggested_member_price": round((product.member_price or product.selling_price) * multiplier, 2),
        "multiplier": multiplier,
        "demand_ratio_7d_30d": round(demand_ratio, 2),
        "stock_ratio": round(stock_ratio, 2),
        "sales_7d": qty_7d,
        "sales_30d": qty_30d,
        "current_stock": stock,
    }


@router.get("/route-optimize")
async def route_optimize(
    date_str: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.order import OrderStatus
    deliveries = await db.execute(
        select(Order).where(
            Order.status == OrderStatus.DELIVERING,
            Order.customer_address.isnot(None),
        ).limit(20)
    )
    orders = deliveries.scalars().all()

    def extract_area(addr):
        if not addr:
            return ""
        parts = addr.split(",")
        return parts[-1].strip() if len(parts) > 1 else parts[0].strip()

    area_groups = {}
    for o in orders:
        area = extract_area(o.customer_address)
        area_groups.setdefault(area, []).append({
            "order_id": str(o.id), "order_number": o.order_number,
            "customer_name": o.customer_name, "customer_address": o.customer_address,
            "total_amount": o.total_amount,
        })

    optimized = []
    for area, items in sorted(area_groups.items()):
        optimized.extend(items)

    return {
        "total_deliveries": len(optimized),
        "areas_covered": list(area_groups.keys()),
        "optimized_route": optimized,
        "estimated_km": len(optimized) * 3.5,
    }
