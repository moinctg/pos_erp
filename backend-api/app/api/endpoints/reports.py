import logging
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.models.order import Order, OrderStatus, PaymentStatus
from app.models.product import Product, Category
from app.models.member import Member, MembershipStatus
from app.models.user import User

logger = logging.getLogger("pos_erp.reports")
router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/sales/summary")
async def sales_summary(
    start_date: str = Query(None),
    end_date: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    now = datetime.now(timezone.utc)
    start = start_date or (now - timedelta(days=30)).strftime("%Y-%m-%d")
    end = end_date or now.strftime("%Y-%m-%d")

    result = await db.execute(
        text("""
            SELECT
                COUNT(*) as total_orders,
                COALESCE(SUM(total_amount), 0) as total_revenue,
                COALESCE(SUM(paid_amount), 0) as total_collected,
                COALESCE(AVG(total_amount), 0) as avg_order_value
            FROM orders
            WHERE created_at >= :start AND created_at <= :end2
              AND status != 'cancelled'
        """), {"start": start, "end2": end + " 23:59:59"}
    )
    row = result.fetchone()

    daily = await db.execute(
        text("""
            SELECT DATE(created_at) as date,
                   COUNT(*) as orders,
                   COALESCE(SUM(total_amount), 0) as revenue
            FROM orders
            WHERE created_at >= :start AND created_at <= :end2
              AND status != 'cancelled'
            GROUP BY DATE(created_at)
            ORDER BY DATE(created_at) DESC
            LIMIT 30
        """), {"start": start, "end2": end + " 23:59:59"}
    )

    return {
        "total_orders": row[0],
        "total_revenue": float(row[1]),
        "total_collected": float(row[2]),
        "avg_order_value": float(row[3]),
        "daily": [{"date": str(r[0]), "orders": r[1], "revenue": float(r[2])} for r in daily.fetchall()],
    }


@router.get("/sales/by-payment")
async def sales_by_payment(
    start_date: str = Query(None),
    end_date: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    now = datetime.now(timezone.utc)
    start = start_date or (now - timedelta(days=30)).strftime("%Y-%m-%d")
    end = end_date or now.strftime("%Y-%m-%d")

    result = await db.execute(
        text("""
            SELECT payment_method, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total
            FROM orders
            WHERE created_at >= :start AND created_at <= :end2
              AND status != 'cancelled'
            GROUP BY payment_method
        """), {"start": start, "end2": end + " 23:59:59"}
    )
    return [{"method": r[0], "count": r[1], "total": float(r[2])} for r in result.fetchall()]


@router.get("/products/top-selling")
async def top_selling_products(
    days: int = Query(30, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT p.id, p.name, p.sku, p.selling_price,
                   COUNT(oi.id) as order_count,
                   COALESCE(SUM(oi.quantity), 0) as total_qty,
                   COALESCE(SUM(oi.total_price), 0) as total_revenue
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN products p ON oi.product_id = p.id
            WHERE o.created_at >= :since AND o.status != 'cancelled'
            GROUP BY p.id, p.name, p.sku, p.selling_price
            ORDER BY total_qty DESC
            LIMIT :lim
        """), {"since": datetime.now(timezone.utc) - timedelta(days=days), "lim": limit}
    )
    return [
        {
            "id": str(r[0]), "name": r[1], "sku": r[2], "price": float(r[3]),
            "order_count": r[4], "total_quantity": float(r[5]), "total_revenue": float(r[6]),
        }
        for r in result.fetchall()
    ]


@router.get("/products/by-category")
async def products_by_category(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT c.id, c.name, COUNT(p.id) as total_products,
                   COALESCE(SUM(p.selling_price * p.min_stock_level), 0) as stock_value
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id AND p.is_active = TRUE
            GROUP BY c.id, c.name
            ORDER BY c.name
        """)
    )
    return [
        {"id": str(r[0]), "name": r[1], "total_products": r[2], "stock_value": float(r[3])}
        for r in result.fetchall()
    ]


@router.get("/members/summary")
async def member_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT
                COUNT(*) as total,
                COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as active,
                COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) as pending,
                COALESCE(SUM(total_purchases), 0) as total_purchases,
                COALESCE(SUM(total_contribution), 0) as total_contributions,
                COALESCE(AVG(loyalty_points), 0) as avg_loyalty
            FROM members
        """)
    )
    row = result.fetchone()
    return {
        "total": row[0],
        "active": row[1],
        "pending": row[2],
        "total_purchases": float(row[3]),
        "total_contributions": float(row[4]),
        "avg_loyalty_points": float(row[5]),
    }


@router.get("/members/top")
async def top_members(
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT id, full_name, phone, total_purchases, purchase_count,
                   total_contribution, loyalty_points, membership_number
            FROM members
            WHERE status = 'active'
            ORDER BY total_purchases DESC
            LIMIT :lim
        """), {"lim": limit}
    )
    return [
        {
            "id": str(r[0]), "name": r[1], "phone": r[2],
            "total_purchases": float(r[3]), "purchase_count": r[4],
            "total_contribution": float(r[5]), "loyalty_points": r[6],
            "membership_number": r[7],
        }
        for r in result.fetchall()
    ]


@router.get("/inventory/summary")
async def inventory_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT
                COUNT(*) as total_products,
                COALESCE(SUM(CASE WHEN i.quantity <= p.min_stock_level THEN 1 ELSE 0 END), 0) as low_stock,
                COALESCE(SUM(CASE WHEN i.quantity = 0 OR i.quantity IS NULL THEN 1 ELSE 0 END), 0) as out_of_stock,
                COALESCE(SUM(p.purchase_price * COALESCE(i.quantity, 0)), 0) as inventory_value
            FROM products p
            LEFT JOIN inventory i ON i.product_id = p.id
            WHERE p.is_active = TRUE
        """)
    )
    row = result.fetchone()
    return {
        "total_products": row[0],
        "low_stock": row[1],
        "out_of_stock": row[2],
        "inventory_value": float(row[3]),
    }
