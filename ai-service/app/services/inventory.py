from datetime import datetime, timedelta, timezone
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import fetch_dict
from app.schemas import InventoryForecastResponse


def predict_inventory(db: Session, product_id: str) -> InventoryForecastResponse:
    product = db.execute(
        text("SELECT id, name FROM products WHERE id = :pid"),
        {"pid": product_id},
    ).fetchone()

    if not product:
        product = db.execute(
            text("""
                SELECT p.id, p.name
                FROM products p
                JOIN inventory i ON p.id = i.product_id
                WHERE i.quantity <= i.reorder_level
                LIMIT 1
            """)
        ).fetchone()

    if not product:
        product = db.execute(
            text("SELECT id, name FROM products LIMIT 1")
        ).fetchone()

    product_id_val = str(product[0])
    product_name = product[1]

    inv = db.execute(
        text("""
            SELECT i.quantity, i.reorder_level, i.reorder_quantity
            FROM inventory i
            WHERE i.product_id = :pid
        """),
        {"pid": product_id_val},
    ).fetchone()

    current_stock = float(inv[0]) if inv else 0
    reorder_level = float(inv[1]) if inv else 0
    reorder_qty = float(inv[2]) if inv else 100

    since_30 = datetime.now(timezone.utc) - timedelta(days=30)
    sales_30 = db.execute(
        text("""
            SELECT COALESCE(SUM(oi.quantity), 0) as total_qty
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE oi.product_id = :pid
              AND o.created_at >= :since
              AND o.status != 'cancelled'
        """),
        {"pid": product_id_val, "since": since_30},
    ).fetchone()

    total_sold_30 = float(sales_30[0]) if sales_30 else 0
    avg_daily_sales = total_sold_30 / 30

    if avg_daily_sales <= 0:
        avg_daily_sales = reorder_qty / 30

    days_until_stockout = int(current_stock / max(avg_daily_sales, 0.01))

    if avg_daily_sales > 0:
        lead_time_days = 3
        suggested_reorder_qty = max(reorder_qty, avg_daily_sales * (lead_time_days + 7))
        suggested_reorder_date = (datetime.now(timezone.utc) + timedelta(days=max(0, days_until_stockout - lead_time_days - 2))).date()
    else:
        suggested_reorder_qty = reorder_qty
        suggested_reorder_date = (datetime.now(timezone.utc) + timedelta(days=30)).date()

    is_critical = current_stock <= reorder_level or days_until_stockout <= 3

    confidence = min(0.95, 0.5 + (avg_daily_sales / max(current_stock, 1)) * 10) if current_stock > 0 else 0.3

    return InventoryForecastResponse(
        product_id=product_id_val,
        product_name=product_name,
        current_stock=current_stock,
        avg_daily_sales=round(avg_daily_sales, 2),
        days_until_stockout=days_until_stockout,
        reorder_level=reorder_level,
        suggested_reorder_date=str(suggested_reorder_date),
        suggested_reorder_quantity=round(suggested_reorder_qty, 2),
        confidence=round(confidence, 2),
        is_critical=is_critical,
    )


def get_critical_inventory(db: Session, limit: int = 10):
    items = db.execute(
        text("""
            SELECT p.id, p.name, i.quantity, i.reorder_level,
                   COALESCE(s.total_sold, 0) as sold_30
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            LEFT JOIN (
                SELECT oi.product_id, SUM(oi.quantity) as total_sold
                FROM order_items oi
                JOIN orders o ON oi.order_id = o.id
                WHERE o.created_at >= :since AND o.status != 'cancelled'
                GROUP BY oi.product_id
            ) s ON p.id = s.product_id
            WHERE i.quantity <= i.reorder_level
            ORDER BY (i.quantity / NULLIF(s.total_sold, 0)) ASC NULLS LAST
            LIMIT :lim
        """),
        {"since": datetime.now(timezone.utc) - timedelta(days=30), "lim": limit},
    )
    rows = fetch_dict(items)

    return [predict_inventory(db, str(r["id"])) for r in rows]


def get_inventory_alerts(db: Session) -> dict:
    critical = db.execute(
        text("""
            SELECT COUNT(*) FROM inventory i
            WHERE i.quantity <= i.reorder_level
        """)
    ).scalar() or 0

    nearly_out = 0
    out_of_stock = 0

    items = db.execute(
        text("""
            SELECT i.quantity, COALESCE(s.total_sold, 0) as sold_30
            FROM inventory i
            LEFT JOIN (
                SELECT oi.product_id, SUM(oi.quantity) as total_sold
                FROM order_items oi
                JOIN orders o ON oi.order_id = o.id
                WHERE o.created_at >= :since AND o.status != 'cancelled'
                GROUP BY oi.product_id
            ) s ON i.product_id = s.product_id
        """),
        {"since": datetime.now(timezone.utc) - timedelta(days=30)},
    ).fetchall()

    for item in items:
        stock = float(item[0])
        sold = float(item[1])
        daily = sold / 30
        if daily > 0 and stock / daily <= 3:
            nearly_out += 1
        if stock <= 0:
            out_of_stock += 1

    return {
        "total_critical": critical,
        "nearly_out_of_stock": nearly_out,
        "out_of_stock": out_of_stock,
        "message": (
            f"{critical} products below reorder level, {nearly_out} will run out within 3 days."
            if critical > 0 else "All inventory levels are healthy."
        ),
    }
