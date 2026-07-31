import logging
from datetime import datetime, timedelta, timezone, date
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.core.database import get_db
from app.core.deps import require_permission



from app.models.user import User

logger = logging.getLogger("pos_erp.reports")
router = APIRouter(prefix="/reports", tags=["Reports"])


def _dt(value: str) -> datetime:
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        return datetime.combine(date.fromisoformat(value), datetime.min.time())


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
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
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
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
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
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    )
    return [{"method": r[0], "count": r[1], "total": float(r[2])} for r in result.fetchall()]


@router.get("/sales/date-wise")
async def sales_date_wise(
    start_date: str = Query(...),
    end_date: str = Query(...),
    group_by: str = Query("day", regex="^(day|week|month)$"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    GROUP_BY_EXPRS = {
        "day": ("DATE(created_at)", "TO_CHAR(DATE(created_at), 'YYYY-MM-DD')"),
        "week": ("DATE_TRUNC('week', created_at)", "TO_CHAR(DATE_TRUNC('week', created_at), 'YYYY-MM-DD')"),
        "month": ("DATE_TRUNC('month', created_at)", "TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM')"),
    }
    date_expr, label_expr = GROUP_BY_EXPRS[group_by]

    result = await db.execute(
        text(f"""
            SELECT {label_expr} as period,
                   COUNT(*) as total_orders,
                   COALESCE(SUM(subtotal), 0) as subtotal,
                   COALESCE(SUM(discount_amount), 0) as total_discount,
                   COALESCE(SUM(tax_amount), 0) as total_tax,
                   COALESCE(SUM(delivery_charge), 0) as total_delivery,
                   COALESCE(SUM(total_amount), 0) as total_revenue,
                   COALESCE(SUM(paid_amount), 0) as total_collected,
                   COALESCE(AVG(total_amount), 0) as avg_order_value
            FROM orders
            WHERE created_at >= :start AND created_at <= :end2
              AND status != 'cancelled'
            GROUP BY {date_expr}
            ORDER BY {date_expr} DESC
        """), {"start": _dt(start_date), "end2": _dt(end_date + " 23:59:59")}
    )
    return [
        {
            "date": r[0], "total_orders": r[1], "subtotal": float(r[2]),
            "total_discount": float(r[3]), "total_tax": float(r[4]),
            "total_delivery": float(r[5]), "total_revenue": float(r[6]),
            "total_collected": float(r[7]), "avg_order_value": float(r[8]),
        }
        for r in result.fetchall()
    ]


@router.get("/sales/hourly")
async def sales_hourly(
    start_date: str = Query(None),
    end_date: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    now = datetime.now(timezone.utc)
    start = start_date or (now - timedelta(days=7)).strftime("%Y-%m-%d")
    end = end_date or now.strftime("%Y-%m-%d")

    result = await db.execute(
        text("""
            SELECT EXTRACT(HOUR FROM created_at) as hour,
                   COUNT(*) as total_orders,
                   COALESCE(SUM(total_amount), 0) as total_revenue,
                   COALESCE(AVG(total_amount), 0) as avg_order
            FROM orders
            WHERE created_at >= :start AND created_at <= :end2
              AND status != 'cancelled'
            GROUP BY EXTRACT(HOUR FROM created_at)
            ORDER BY hour
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    )
    return [
        {"hour": int(r[0]), "total_orders": r[1], "total_revenue": float(r[2]), "avg_order": float(r[3])}
        for r in result.fetchall()
    ]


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


@router.get("/products/sales")
async def product_sales(
    start_date: str = Query(...),
    end_date: str = Query(...),
    product_id: str = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    query = """
        SELECT p.id, p.name, p.sku, p.selling_price, p.purchase_price,
               c.name as category_name,
               COUNT(oi.id) as order_count,
               COALESCE(SUM(oi.quantity), 0) as total_qty,
               COALESCE(SUM(oi.total_price), 0) as total_revenue,
               COALESCE(SUM(oi.quantity), 0) * p.purchase_price as total_cost,
               COALESCE(SUM(oi.total_price), 0) - COALESCE(SUM(oi.quantity), 0) * p.purchase_price as profit
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        JOIN products p ON oi.product_id = p.id
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE o.created_at >= :start AND o.created_at <= :end2
          AND o.status != 'cancelled'
    """
    params = {"start": _dt(start_date), "end2": _dt(end_date + " 23:59:59")}
    if product_id:
        query += " AND p.id = :product_id"
        params["product_id"] = product_id
    query += """
        GROUP BY p.id, p.name, p.sku, p.selling_price, p.purchase_price, c.name
        ORDER BY total_qty DESC
        LIMIT :lim
    """
    params["lim"] = limit

    result = await db.execute(text(query), params)
    return [
        {
            "id": str(r[0]), "name": r[1], "sku": r[2], "price": float(r[3]),
            "cost": float(r[4]), "category": r[5],
            "order_count": r[6], "total_quantity": float(r[7]),
            "total_revenue": float(r[8]), "total_cost": float(r[9]), "profit": float(r[10]),
        }
        for r in result.fetchall()
    ]


@router.get("/categories/sales")
async def category_sales(
    start_date: str = Query(...),
    end_date: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT c.id, c.name,
                   COUNT(DISTINCT o.id) as total_orders,
                   COUNT(oi.id) as total_items,
                   COALESCE(SUM(oi.quantity), 0) as total_qty,
                   COALESCE(SUM(oi.total_price), 0) as total_revenue,
                   COALESCE(AVG(oi.total_price), 0) as avg_item_price
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id
            LEFT JOIN order_items oi ON oi.product_id = p.id
            LEFT JOIN orders o ON oi.order_id = o.id AND o.status != 'cancelled'
                AND o.created_at >= :start AND o.created_at <= :end2
            GROUP BY c.id, c.name
            ORDER BY total_revenue DESC
        """), {"start": _dt(start_date), "end2": _dt(end_date + " 23:59:59")}
    )
    return [
        {
            "id": str(r[0]), "name": r[1], "total_orders": r[2],
            "total_items": r[3], "total_quantity": float(r[4]),
            "total_revenue": float(r[5]), "avg_item_price": float(r[6]),
        }
        for r in result.fetchall()
    ]


@router.get("/members/purchases")
async def member_purchases(
    start_date: str = Query(None),
    end_date: str = Query(None),
    member_id: str = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    now = datetime.now(timezone.utc)
    start = start_date or (now - timedelta(days=30)).strftime("%Y-%m-%d")
    end = end_date or now.strftime("%Y-%m-%d")

    query = """
        SELECT m.id, m.full_name, m.phone, m.membership_number,
               COUNT(o.id) as total_orders,
               COALESCE(SUM(o.total_amount), 0) as total_spent,
               COALESCE(AVG(o.total_amount), 0) as avg_order_value,
               COALESCE(SUM(o.loyalty_points_earned), 0) as points_earned,
               MAX(o.created_at) as last_purchase
        FROM members m
        LEFT JOIN orders o ON o.member_id = m.id
            AND o.created_at >= :start AND o.created_at <= :end2
            AND o.status != 'cancelled'
        WHERE m.status = 'active'
    """
    params = {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    if member_id:
        query += " AND m.id = :member_id"
        params["member_id"] = member_id
    query += """
        GROUP BY m.id, m.full_name, m.phone, m.membership_number
        ORDER BY total_spent DESC
        LIMIT :lim
    """
    params["lim"] = limit

    result = await db.execute(text(query), params)
    return [
        {
            "id": str(r[0]), "name": r[1], "phone": r[2], "membership_number": r[3],
            "total_orders": r[4], "total_spent": float(r[5]),
            "avg_order_value": float(r[6]), "points_earned": r[7],
            "last_purchase": str(r[8]) if r[8] else None,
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


@router.get("/inventory/stock-movements")
async def stock_movements(
    start_date: str = Query(None),
    end_date: str = Query(None),
    product_id: str = Query(None),
    movement_type: str = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    now = datetime.now(timezone.utc)
    start = start_date or (now - timedelta(days=30)).strftime("%Y-%m-%d")
    end = end_date or now.strftime("%Y-%m-%d")

    query = """
        SELECT sm.id, sm.movement_type, sm.quantity, sm.notes, sm.created_at,
               p.name as product_name, p.sku,
               w.name as warehouse_name
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        LEFT JOIN warehouses w ON sm.warehouse_id = w.id
        WHERE sm.created_at >= :start AND sm.created_at <= :end2
    """
    params = {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    if product_id:
        query += " AND sm.product_id = :product_id"
        params["product_id"] = product_id
    if movement_type:
        query += " AND sm.movement_type = :mt"
        params["mt"] = movement_type
    query += " ORDER BY sm.created_at DESC LIMIT :lim"
    params["lim"] = limit

    result = await db.execute(text(query), params)
    return [
        {
            "id": str(r[0]), "type": r[1], "quantity": float(r[2]),
            "notes": r[3], "created_at": str(r[4]),
            "product_name": r[5], "sku": r[6], "warehouse": r[7],
        }
        for r in result.fetchall()
    ]


@router.get("/purchases/summary")
async def purchase_summary(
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
                COUNT(*) as total_pos,
                COALESCE(SUM(total_amount), 0) as total_purchased,
                COALESCE(AVG(total_amount), 0) as avg_po_value,
                COUNT(CASE WHEN status = 'received' THEN 1 END) as received,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
                COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled
            FROM purchase_orders
            WHERE created_at >= :start AND created_at <= :end2
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    )
    row = result.fetchone()

    daily = await db.execute(
        text("""
            SELECT DATE(created_at) as date, COUNT(*) as orders,
                   COALESCE(SUM(total_amount), 0) as total
            FROM purchase_orders
            WHERE created_at >= :start AND created_at <= :end2
            GROUP BY DATE(created_at)
            ORDER BY DATE(created_at) DESC
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    )

    return {
        "total_pos": row[0],
        "total_purchased": float(row[1]),
        "avg_po_value": float(row[2]),
        "received": row[3],
        "pending": row[4],
        "cancelled": row[5],
        "daily": [{"date": str(r[0]), "orders": r[1], "total": float(r[2])} for r in daily.fetchall()],
    }


@router.get("/purchases/by-vendor")
async def purchases_by_vendor(
    start_date: str = Query(None),
    end_date: str = Query(None),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    now = datetime.now(timezone.utc)
    start = start_date or (now - timedelta(days=30)).strftime("%Y-%m-%d")
    end = end_date or now.strftime("%Y-%m-%d")

    result = await db.execute(
        text("""
            SELECT v.id, v.name,
                   COUNT(po.id) as total_orders,
                   COALESCE(SUM(po.total_amount), 0) as total_purchased,
                   COALESCE(AVG(po.total_amount), 0) as avg_order_value
            FROM vendors v
            LEFT JOIN purchase_orders po ON po.vendor_id = v.id
                AND po.created_at >= :start AND po.created_at <= :end2
            GROUP BY v.id, v.name
            ORDER BY total_purchased DESC
            LIMIT :lim
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59"), "lim": limit}
    )
    return [
        {
            "id": str(r[0]), "name": r[1], "total_orders": r[2],
            "total_purchased": float(r[3]), "avg_order_value": float(r[4]),
        }
        for r in result.fetchall()
    ]


@router.get("/products/low-stock")
async def low_stock_products(
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT p.id, p.name, p.sku, p.selling_price, p.purchase_price,
                   p.min_stock_level, p.max_stock_level,
                   COALESCE(i.quantity, 0) as current_stock,
                   c.name as category_name
            FROM products p
            LEFT JOIN inventory i ON i.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = TRUE
              AND (COALESCE(i.quantity, 0) <= p.min_stock_level OR i.quantity IS NULL)
            ORDER BY COALESCE(i.quantity, 0) ASC
            LIMIT :lim
        """), {"lim": limit}
    )
    return [
        {
            "id": str(r[0]), "name": r[1], "sku": r[2], "price": float(r[3]),
            "cost": float(r[4]), "min_stock": r[5], "max_stock": r[6],
            "current_stock": float(r[7]), "category": r[8],
        }
        for r in result.fetchall()
    ]


@router.get("/products/expiring")
async def expiring_products(
    days: int = Query(30, ge=1),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            SELECT b.id, b.batch_number, b.quantity, b.expiry_date, b.purchase_price,
                   p.name as product_name, p.sku
            FROM batches b
            JOIN products p ON b.product_id = p.id
            WHERE b.expiry_date IS NOT NULL
              AND b.expiry_date <= CURRENT_DATE + :days * INTERVAL '1 day'
              AND b.expiry_date >= CURRENT_DATE
              AND b.is_active = TRUE
              AND b.quantity > 0
            ORDER BY b.expiry_date ASC
        """), {"days": days}
    )
    return [
        {
            "id": str(r[0]), "batch_number": r[1], "quantity": float(r[2]),
            "expiry_date": str(r[3]), "purchase_price": float(r[4]),
            "product_name": r[5], "sku": r[6],
        }
        for r in result.fetchall()
    ]


@router.get("/profit-loss")
async def profit_loss(
    start_date: str = Query(...),
    end_date: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    sales = await db.execute(
        text("""
            SELECT
                COALESCE(SUM(oi.total_price), 0) as total_revenue,
                COALESCE(SUM(oi.quantity * p.purchase_price), 0) as total_cost,
                COALESCE(SUM(oi.total_price) - SUM(oi.quantity * p.purchase_price), 0) as gross_profit
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN products p ON oi.product_id = p.id
            WHERE o.created_at >= :start AND o.created_at <= :end2
              AND o.status != 'cancelled'
        """), {"start": _dt(start_date), "end2": _dt(end_date + " 23:59:59")}
    )
    sales_row = sales.fetchone()

    purchases = await db.execute(
        text("""
            SELECT COALESCE(SUM(total_amount), 0) as total_purchases
            FROM purchase_orders
            WHERE created_at >= :start AND created_at <= :end2
              AND status IN ('approved', 'received')
        """), {"start": _dt(start_date), "end2": _dt(end_date + " 23:59:59")}
    )
    purchase_row = purchases.fetchone()

    revenue = float(sales_row[0])
    cogs = float(sales_row[1])
    gross_profit = float(sales_row[2])
    total_purchases = float(purchase_row[0])
    profit_margin = (gross_profit / revenue * 100) if revenue > 0 else 0

    return {
        "total_revenue": revenue,
        "total_cost_of_goods": cogs,
        "gross_profit": gross_profit,
        "profit_margin": round(profit_margin, 2),
        "total_purchases": total_purchases,
    }


@router.get("/cashier/performance")
async def cashier_performance(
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
            SELECT u.id, u.full_name,
                   COUNT(o.id) as total_orders,
                   COALESCE(SUM(o.total_amount), 0) as total_sales,
                   COALESCE(AVG(o.total_amount), 0) as avg_order_value,
                   COALESCE(SUM(o.discount_amount), 0) as total_discounts
            FROM users u
            LEFT JOIN orders o ON o.created_by = u.id
                AND o.created_at >= :start AND o.created_at <= :end2
                AND o.status != 'cancelled'
            WHERE u.role = 'cashier'
            GROUP BY u.id, u.full_name
            ORDER BY total_sales DESC
        """), {"start": _dt(start), "end2": _dt(end + " 23:59:59")}
    )
    return [
        {
            "id": str(r[0]), "name": r[1], "total_orders": r[2],
            "total_sales": float(r[3]), "avg_order_value": float(r[4]),
            "total_discounts": float(r[5]),
        }
        for r in result.fetchall()
    ]


@router.get("/daily-comparison")
async def daily_comparison(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    result = await db.execute(
        text("""
            WITH today AS (
                SELECT
                    COUNT(*) as orders,
                    COALESCE(SUM(total_amount), 0) as revenue
                FROM orders
                WHERE DATE(created_at) = CURRENT_DATE AND status != 'cancelled'
            ),
            yesterday AS (
                SELECT
                    COUNT(*) as orders,
                    COALESCE(SUM(total_amount), 0) as revenue
                FROM orders
                WHERE DATE(created_at) = CURRENT_DATE - INTERVAL '1 day' AND status != 'cancelled'
            ),
            this_week AS (
                SELECT
                    COUNT(*) as orders,
                    COALESCE(SUM(total_amount), 0) as revenue
                FROM orders
                WHERE created_at >= DATE_TRUNC('week', CURRENT_DATE) AND status != 'cancelled'
            ),
            last_week AS (
                SELECT
                    COUNT(*) as orders,
                    COALESCE(SUM(total_amount), 0) as revenue
                FROM orders
                WHERE created_at >= DATE_TRUNC('week', CURRENT_DATE - INTERVAL '7 days')
                  AND created_at < DATE_TRUNC('week', CURRENT_DATE) AND status != 'cancelled'
            )
            SELECT
                t.orders as today_orders, t.revenue as today_revenue,
                y.orders as yesterday_orders, y.revenue as yesterday_revenue,
                w.orders as this_week_orders, w.revenue as this_week_revenue,
                lw.orders as last_week_orders, lw.revenue as last_week_revenue
            FROM today t, yesterday y, this_week w, last_week lw
        """)
    )
    row = result.fetchone()
    return {
        "today": {"orders": row[0], "revenue": float(row[1])},
        "yesterday": {"orders": row[2], "revenue": float(row[3])},
        "this_week": {"orders": row[4], "revenue": float(row[5])},
        "last_week": {"orders": row[6], "revenue": float(row[7])},
    }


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
