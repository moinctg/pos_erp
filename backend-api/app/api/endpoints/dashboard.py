from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, date, timedelta, timezone

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.config import settings
from app.models.order import Order
from app.models.product import Product
from app.models.member import Member
from app.models.user import User
from app.services.ai_client import (
    ask_ai,
    get_sales_forecast,
    get_inventory_forecast,
    get_critical_inventory,
    get_inventory_alerts,
    get_supplier_recommendations,
    get_top_forecasts,
    get_seasonal_trends,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
async def dashboard_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today_start = datetime.combine(date.today(), datetime.min.time()).replace(tzinfo=timezone.utc)
    month_start = datetime.combine(date.today().replace(day=1), datetime.min.time()).replace(tzinfo=timezone.utc)

    today_sales = await db.execute(
        select(func.coalesce(func.sum(Order.total_amount), 0))
        .where(Order.created_at >= today_start)
    )
    month_sales = await db.execute(
        select(func.coalesce(func.sum(Order.total_amount), 0))
        .where(Order.created_at >= month_start)
    )

    total_products = await db.execute(select(func.count(Product.id)))
    total_members = await db.execute(select(func.count(Member.id)))
    active_members = await db.execute(
        select(func.count(Member.id)).where(Member.status == "active")
    )

    low_stock = await db.execute(
        text("SELECT COUNT(*) FROM products p JOIN inventory i ON p.id = i.product_id WHERE i.quantity <= i.reorder_level")
    )

    pending_members = await db.execute(
        select(func.count(Member.id)).where(Member.status == "pending")
    )

    today_orders = await db.execute(
        select(func.count(Order.id)).where(Order.created_at >= today_start)
    )

    return {
        "today_sales": float(today_sales.scalar()),
        "month_sales": float(month_sales.scalar()),
        "total_products": total_products.scalar(),
        "total_members": total_members.scalar(),
        "active_members": active_members.scalar(),
        "pending_members": pending_members.scalar(),
        "low_stock_items": low_stock.scalar(),
        "today_orders": today_orders.scalar(),
    }


@router.get("/top-products")
async def top_products(
    days: int = Query(30, ge=1),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    since = datetime.now(timezone.utc) - timedelta(days=days)

    result = await db.execute(
        text("""
            SELECT oi.product_id, p.name, p.sku, SUM(oi.quantity) as total_qty,
                   SUM(oi.total_price) as total_revenue
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN products p ON oi.product_id = p.id
            WHERE o.created_at >= :since AND o.status != 'cancelled'
            GROUP BY oi.product_id, p.name, p.sku
            ORDER BY total_qty DESC
            LIMIT :limit
        """),
        {"since": since, "limit": limit},
    )
    rows = result.fetchall()
    return [
        {
            "product_id": str(row[0]),
            "name": row[1],
            "sku": row[2],
            "quantity_sold": float(row[3]),
            "revenue": float(row[4]),
        }
        for row in rows
    ]


@router.get("/revenue-chart")
async def revenue_chart(
    days: int = Query(7, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    since = datetime.now(timezone.utc) - timedelta(days=days)

    result = await db.execute(
        text("""
            SELECT DATE(created_at) as sale_date,
                   SUM(total_amount) as revenue,
                   COUNT(*) as orders
            FROM orders
            WHERE created_at >= :since AND status != 'cancelled'
            GROUP BY DATE(created_at)
            ORDER BY sale_date
        """),
        {"since": since},
    )
    rows = result.fetchall()
    return [
        {"date": str(row[0]), "revenue": float(row[1]), "orders": row[2]}
        for row in rows
    ]


@router.get("/ai-ask")
async def ai_ask(
    query: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if settings.AI_ENABLED:
        result = await ask_ai(query)
        if result:
            return result

    query_lower = query.lower()
    today_start = datetime.combine(date.today(), datetime.min.time()).replace(tzinfo=timezone.utc)

    result = await db.execute(select(func.coalesce(func.sum(Order.total_amount), 0)))
    total_revenue = float(result.scalar())

    result = await db.execute(select(func.count(Order.id)))
    total_orders = result.scalar()

    result = await db.execute(select(func.count(Member.id)))
    total_members = result.scalar()

    result = await db.execute(
        select(func.coalesce(func.sum(Order.total_amount), 0))
        .where(Order.created_at >= today_start)
    )
    today_sales = float(result.scalar())

    result = await db.execute(
        text("SELECT p.name, SUM(oi.quantity) as qty FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE o.status != 'cancelled' GROUP BY p.name ORDER BY qty DESC LIMIT 5")
    )
    top_products_data = [{"name": r[0], "quantity": float(r[1])} for r in result.fetchall()]

    if "sale" in query_lower or "revenue" in query_lower:
        if "today" in query_lower:
            answer = f"Today's sales are ৳{today_sales:,.2f}."
        else:
            answer = f"Total revenue is ৳{total_revenue:,.2f}. Today's sales are ৳{today_sales:,.2f}."
    elif "product" in query_lower or "selling" in query_lower:
        product_names = [p["name"] for p in top_products_data[:3]]
        answer = f"Top selling products: {', '.join(product_names)}." if product_names else "No product data available."
    elif "member" in query_lower:
        answer = f"We have {total_members} registered members."
    elif "order" in query_lower:
        answer = f"Total orders: {total_orders}."
    elif "profit" in query_lower:
        answer = f"Total revenue is ৳{total_revenue:,.2f} with {total_orders} orders. Estimated net profit: ৳{total_revenue * 0.12:,.2f}."
    else:
        answer = f"Today's sales: ৳{today_sales:,.2f}, Total revenue: ৳{total_revenue:,.2f}, Members: {total_members}."

    return {
        "answer": answer,
        "confidence": 0.7,
        "data": {
            "total_revenue": total_revenue,
            "today_sales": today_sales,
            "total_orders": total_orders,
            "total_members": total_members,
            "top_products": top_products_data,
        },
    }


@router.get("/ai/forecast/{product_id}")
async def product_forecast(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    forecast_data = await get_sales_forecast(product_id)
    inventory_data = await get_inventory_forecast(product_id)

    return {
        "sales_forecast": forecast_data,
        "inventory_forecast": inventory_data,
    }


@router.get("/ai/inventory-alerts")
async def ai_inventory_alerts(
    current_user: User = Depends(get_current_user),
):
    alerts = await get_inventory_alerts()
    critical = await get_critical_inventory(5)
    return {"alerts": alerts, "critical_items": critical}


@router.get("/ai/supplier-recommendations")
async def ai_supplier_recs(
    product_id: str = Query(None),
    limit: int = Query(5, ge=1, le=20),
    current_user: User = Depends(get_current_user),
):
    recs = await get_supplier_recommendations(product_id=product_id, limit=limit)
    return {"recommendations": recs}


@router.get("/ai/trends")
async def ai_trends(
    current_user: User = Depends(get_current_user),
):
    top_forecasts = await get_top_forecasts(5)
    return {"top_forecasts": top_forecasts}
