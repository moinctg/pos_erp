from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import fetch_dict
from app.schemas import ForecastResponse


def get_sales_forecast(
    db: Session,
    product_id: str,
    historical_days: int = 90,
    forecast_days: int = 30,
) -> ForecastResponse:
    product = db.execute(
        text("SELECT id, name FROM products WHERE id = :pid"),
        {"pid": product_id},
    ).fetchone()

    if not product:
        product = db.execute(
            text("SELECT id, name FROM products LIMIT 1")
        ).fetchone()

    product_name = product[1] if product else "Unknown"
    product_id_val = str(product[0]) if product else product_id

    since = datetime.now(timezone.utc) - timedelta(days=historical_days)

    daily_sales = db.execute(
        text("""
            SELECT DATE(o.created_at) as sale_date,
                   COALESCE(SUM(oi.quantity), 0) as quantity,
                   COALESCE(SUM(oi.total_price), 0) as revenue
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE oi.product_id = :pid
              AND o.created_at >= :since
              AND o.status != 'cancelled'
            GROUP BY DATE(o.created_at)
            ORDER BY sale_date
        """),
        {"pid": product_id_val, "since": since},
    )
    rows = fetch_dict(daily_sales)

    historical = [
        {"date": str(r["sale_date"]), "quantity": float(r["quantity"]), "revenue": float(r["revenue"])}
        for r in rows
    ]

    quantities = [float(r["quantity"]) for r in rows]
    total_qty = sum(quantities)
    avg_daily = total_qty / historical_days if historical_days else 0

    trend = "stable"
    if len(quantities) >= 14:
        first_week = sum(quantities[:7]) / 7
        last_week = sum(quantities[-7:]) / 7
        if last_week > first_week * 1.2:
            trend = "increasing"
        elif last_week < first_week * 0.8:
            trend = "decreasing"

    import math
    std = math.sqrt(sum((q - avg_daily) ** 2 for q in quantities) / max(len(quantities), 1)) if quantities else 0
    cv = std / max(avg_daily, 0.01)
    confidence = max(0.3, min(0.95, 1.0 - cv / 2))

    predictions = []
    next_month_estimate = 0.0
    for d in range(1, forecast_days + 1):
        future_date = (datetime.now(timezone.utc) + timedelta(days=d)).date()
        growth_factor = 1.0
        if trend == "increasing":
            growth_factor = 1.0 + (d * 0.005)
        elif trend == "decreasing":
            growth_factor = 1.0 - (d * 0.003)

        predicted_qty = max(0, avg_daily * growth_factor)
        revenue = predicted_qty * (float(rows[-1]["revenue"]) / max(float(rows[-1]["quantity"]), 0.01) if rows and float(rows[-1]["quantity"]) > 0 else 1.0)

        predictions.append({
            "date": str(future_date),
            "predicted_quantity": round(predicted_qty, 2),
            "predicted_revenue": round(revenue, 2),
        })
        next_month_estimate += predicted_qty

    suggested_purchase = max(0, next_month_estimate - total_qty / (historical_days / 30) * 0.3) if historical_days > 0 else 0

    return ForecastResponse(
        product_id=product_id_val,
        product_name=product_name,
        predictions=predictions,
        historical=historical,
        trend=trend,
        confidence=round(confidence, 2),
        suggested_purchase_quantity=round(suggested_purchase, 2),
        next_month_estimate=round(next_month_estimate, 2),
    )


def get_seasonal_trends(db: Session, product_id: str, months: int = 12):
    product = db.execute(
        text("SELECT id, name FROM products WHERE id = :pid"),
        {"pid": product_id},
    ).fetchone()

    if not product:
        product = db.execute(
            text("SELECT id, name FROM products LIMIT 1")
        ).fetchone()

    product_id_val = str(product[0])
    product_name = product[1]

    since = datetime.now(timezone.utc) - timedelta(days=months * 30)

    monthly = db.execute(
        text("""
            SELECT EXTRACT(MONTH FROM o.created_at) as month_num,
                   TO_CHAR(o.created_at, 'Month') as month_name,
                   COALESCE(SUM(oi.quantity), 0) as total_qty,
                   COALESCE(SUM(oi.total_price), 0) as total_revenue
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE oi.product_id = :pid
              AND o.created_at >= :since
              AND o.status != 'cancelled'
            GROUP BY month_num, month_name
            ORDER BY month_num
        """),
        {"pid": product_id_val, "since": since},
    )
    rows = fetch_dict(monthly)

    month_names = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
    ]

    monthly_map = {int(r["month_num"]): float(r["total_qty"]) for r in rows}
    monthly_averages = [
        {"month": month_names[i], "month_num": i + 1, "average_quantity": monthly_map.get(i + 1, 0)}
        for i in range(12)
    ]

    values = [m["average_quantity"] for m in monthly_averages]
    max_val = max(values) if values else 1
    min_val = min(values) if values else 0
    overall_avg = sum(values) / max(len(values), 1)

    peak_month = max(monthly_averages, key=lambda m: m["average_quantity"])["month"] if monthly_averages else "N/A"
    low_month = min(monthly_averages, key=lambda m: m["average_quantity"])["month"] if monthly_averages else "N/A"
    seasonal_factor = round(max_val / max(overall_avg, 0.01), 2) if overall_avg > 0 else 1.0

    from datetime import date as dt_date
    current_month = dt_date.today().month
    current_val = monthly_map.get(current_month, 0)
    last_month_val = monthly_map.get(current_month - 1 if current_month > 1 else 12, 0)

    if last_month_val > 0 and current_val > last_month_val * 1.15:
        predicted_trend = "increasing"
    elif last_month_val > 0 and current_val < last_month_val * 0.85:
        predicted_trend = "decreasing"
    else:
        predicted_trend = "stable"

    from app.schemas import SeasonalTrendResponse
    return SeasonalTrendResponse(
        product_id=product_id_val,
        product_name=product_name,
        monthly_averages=monthly_averages,
        peak_month=peak_month,
        low_month=low_month,
        seasonal_factor=seasonal_factor,
        predicted_trend=predicted_trend,
    )


def get_top_forecasts(db: Session, limit: int = 5):
    products = db.execute(
        text("""
            SELECT p.id, p.name,
                   COALESCE(SUM(oi.quantity), 0) as total_sold
            FROM products p
            LEFT JOIN order_items oi ON p.id = oi.product_id
            LEFT JOIN orders o ON oi.order_id = o.id
                AND o.created_at >= :since
                AND o.status != 'cancelled'
            GROUP BY p.id, p.name
            ORDER BY total_sold DESC
            LIMIT :lim
        """),
        {"since": datetime.now(timezone.utc) - timedelta(days=30), "lim": limit},
    )
    rows = fetch_dict(products)

    results = []
    for r in rows:
        forecast = get_sales_forecast(db, str(r["id"]), 90, 30)
        results.append(forecast)

    return results
