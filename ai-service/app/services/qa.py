import json
from datetime import datetime, timedelta, timezone, date
from typing import Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import fetch_dict
from app.config import settings
from app.schemas import AskResponse


def generate_follow_up_questions(query: str) -> list[str]:
    query_lower = query.lower()
    questions = []

    if "sale" in query_lower or "revenue" in query_lower:
        questions = [
            "How do sales compare to last month?",
            "Which products are driving the most revenue?",
            "What's the predicted sales for next month?",
        ]
    elif "product" in query_lower:
        questions = [
            "Which product has the highest profit margin?",
            "What products are frequently bought together?",
            "Are there any slow-moving products I should discount?",
        ]
    elif "member" in query_lower:
        questions = [
            "Which members have the highest purchase value?",
            "How many new members joined this month?",
            "What's the member retention rate?",
        ]
    elif "profit" in query_lower:
        questions = [
            "What's the profit trend over the last 6 months?",
            "Which category is most profitable?",
            "How can we increase profit margins?",
        ]
    elif "stock" in query_lower or "inventory" in query_lower:
        questions = [
            "What products are about to run out?",
            "Which items should I reorder today?",
            "What's the inventory turnover rate?",
        ]
    elif "vendor" in query_lower or "supplier" in query_lower:
        questions = [
            "Who is our best performing vendor?",
            "Which vendors have the fastest delivery?",
            "Are there cheaper alternatives for our top products?",
        ]

    if not questions:
        questions = [
            "What are today's sales?",
            "Show me my top products",
            "Any inventory alerts?",
            "How is this month's profit?",
        ]

    return questions


def ask_ai(db: Session, query: str, context: Optional[dict] = None) -> AskResponse:
    query_lower = query.lower()
    today = date.today()
    month_start = date(today.year, today.month, 1)
    today_dt = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
    month_start_dt = datetime.combine(month_start, datetime.min.time()).replace(tzinfo=timezone.utc)

    data = {}

    if "sale" in query_lower or "revenue" in query_lower or "income" in query_lower:
        is_today = "today" in query_lower
        is_month = "month" in query_lower

        if is_today:
            result = db.execute(
                text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= :since AND status != 'cancelled'"),
                {"since": today_dt},
            )
            total_sales = float(result.scalar())
            result = db.execute(
                text("SELECT COUNT(*) FROM orders WHERE created_at >= :since AND status != 'cancelled'"),
                {"since": today_dt},
            )
            order_count = result.scalar()

            yesterday = today_dt - timedelta(days=1)
            result = db.execute(
                text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= :since AND created_at < :today AND status != 'cancelled'"),
                {"since": yesterday, "today": today_dt},
            )
            yesterday_sales = float(result.scalar())
            change_pct = ((total_sales - yesterday_sales) / max(yesterday_sales, 1)) * 100

            direction = "higher" if change_pct > 0 else "lower"
            answer = (
                f"Today's sales are ৳{total_sales:,.2f} from {order_count} orders. "
                f"This is {abs(change_pct):.0f}% {direction} than yesterday (৳{yesterday_sales:,.2f})."
            )
            data = {"total_sales": total_sales, "order_count": order_count, "yesterday_sales": yesterday_sales, "change_percent": round(change_pct, 1)}

        elif is_month:
            result = db.execute(
                text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= :since AND status != 'cancelled"),
                {"since": month_start_dt},
            )
            month_sales = float(result.scalar())
            result = db.execute(
                text("SELECT COUNT(*) FROM orders WHERE created_at >= :since AND status != 'cancelled"),
                {"since": month_start_dt},
            )
            order_count = result.scalar()

            last_month_start = month_start_dt - timedelta(days=30)
            result = db.execute(
                text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= :since AND created_at < :this_month AND status != 'cancelled"),
                {"since": last_month_start, "this_month": month_start_dt},
            )
            last_month_sales = float(result.scalar())
            change_pct = ((month_sales - last_month_sales) / max(last_month_sales, 1)) * 100

            days_elapsed = today.day
            daily_avg = month_sales / max(days_elapsed, 1)
            projected = daily_avg * 30

            answer = (
                f"This month's sales so far are ৳{month_sales:,.2f} from {order_count} orders. "
                f"Daily average: ৳{daily_avg:,.2f}. "
                f"Projected month-end: ৳{projected:,.2f}. "
            )
            if change_pct != 0:
                direction = "up" if change_pct > 0 else "down"
                answer += f"That's {abs(change_pct):.0f}% {direction} from last month (৳{last_month_sales:,.2f})."
            data = {"month_sales": month_sales, "order_count": order_count, "daily_avg": round(daily_avg, 2), "projected": round(projected, 2)}

        else:
            result = db.execute(text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status != 'cancelled"))
            total_revenue = float(result.scalar())
            result = db.execute(text("SELECT COUNT(*) FROM orders WHERE status != 'cancelled"))
            total_orders = result.scalar()
            answer = f"Total all-time revenue is ৳{total_revenue:,.2f} from {total_orders} orders."
            data = {"total_revenue": total_revenue, "total_orders": total_orders}

    elif "product" in query_lower or "selling" in query_lower:
        top = db.execute(
            text("""
                SELECT p.name, SUM(oi.quantity) as qty, SUM(oi.total_price) as revenue
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                JOIN orders o ON oi.order_id = o.id
                WHERE o.created_at >= :since AND o.status != 'cancelled'
                GROUP BY p.name
                ORDER BY qty DESC
                LIMIT 5
            """),
            {"since": month_start_dt},
        )
        top_products = fetch_dict(top)

        if top_products:
            product_list = ", ".join([f"{p['name']} ({float(p['qty']):.0f} units)" for p in top_products])
            answer = f"Top selling products this month: {product_list}."
            data = {"top_products": top_products}
        else:
            answer = "No product sales data found for this month."
            data = {"top_products": []}

    elif "profit" in query_lower:
        result = db.execute(
            text("""
                SELECT COALESCE(SUM(total_amount), 0),
                       COALESCE(SUM(discount_amount), 0)
                FROM orders WHERE created_at >= :since AND status != 'cancelled'
            """),
            {"since": month_start_dt},
        )
        row = result.fetchone()
        revenue = float(row[0]) if row else 0
        discounts = float(row[1]) if row else 0

        estimated_cogs_percent = 0.78
        estimated_expenses_percent = 0.08
        gross_profit = revenue * (1 - estimated_cogs_percent)
        net_profit = gross_profit - (revenue * estimated_expenses_percent)
        margin = (net_profit / revenue * 100) if revenue > 0 else 0

        answer = (
            f"This month's estimated profit: Gross ৳{gross_profit:,.2f}, Net ৳{net_profit:,.2f} "
            f"({margin:.1f}% margin) on revenue of ৳{revenue:,.2f}."
        )
        data = {"revenue": revenue, "gross_profit": round(gross_profit, 2), "net_profit": round(net_profit, 2), "margin": round(margin, 1)}

    elif "member" in query_lower:
        total = db.execute(text("SELECT COUNT(*) FROM members")).scalar()
        active = db.execute(text("SELECT COUNT(*) FROM members WHERE status = 'active'")).scalar()
        pending = db.execute(text("SELECT COUNT(*) FROM members WHERE status = 'pending'")).scalar()
        new_this_month = db.execute(
            text("SELECT COUNT(*) FROM members WHERE created_at >= :since"),
            {"since": month_start_dt},
        ).scalar()

        if "new" in query_lower or "join" in query_lower:
            answer = f"{new_this_month} new members joined this month. Total members: {total}."
        elif "pending" in query_lower:
            answer = f"You have {pending} members pending approval."
        elif "active" in query_lower:
            answer = f"{active} out of {total} members are active ({(active/max(total,1)*100):.0f}%)."
        else:
            answer = f"Total: {total} members ({active} active, {pending} pending). {new_this_month} joined this month."
        data = {"total": total, "active": active, "pending": pending, "new_this_month": new_this_month}

    elif "stock" in query_lower or "inventory" in query_lower or "run out" in query_lower:
        critical = db.execute(
            text("SELECT COUNT(*) FROM inventory WHERE quantity <= reorder_level")
        ).scalar()
        out_of_stock = db.execute(
            text("SELECT COUNT(*) FROM inventory WHERE quantity <= 0")
        ).scalar()

        top_critical = db.execute(
            text("""
                SELECT p.name, i.quantity, i.reorder_level
                FROM inventory i
                JOIN products p ON i.product_id = p.id
                WHERE i.quantity <= i.reorder_level
                ORDER BY (i.quantity::float / NULLIF(i.reorder_level, 0)) ASC
                LIMIT 3
            """)
        ).fetchall()

        critical_names = [f"{r[0]} (stock: {float(r[1]):.0f})" for r in top_critical] if top_critical else []
        details = f" Including: {', '.join(critical_names)}." if critical_names else ""

        answer = (
            f"Inventory Alert: {critical} products below reorder level, "
            f"{out_of_stock} out of stock.{details}"
        )
        data = {"critical_count": critical, "out_of_stock": out_of_stock, "critical_products": critical_names}

    elif "vendor" in query_lower or "supplier" in query_lower:
        total = db.execute(text("SELECT COUNT(*) FROM vendors WHERE is_active = TRUE")).scalar()
        top = db.execute(
            text("""
                SELECT company_name, quality_rating, delivery_rating, total_purchases
                FROM vendors WHERE is_active = TRUE
                ORDER BY (quality_rating + delivery_rating) DESC
                LIMIT 3
            """)
        ).fetchall()

        if top:
            top_names = [f"{r[0]} (quality: {float(r[1]):.1f})" for r in top]
            answer = f"Top {len(top)} of {total} active vendors: {', '.join(top_names)}."
        else:
            answer = f"You have {total} active vendors."
        data = {"total_vendors": total}

    elif "order" in query_lower:
        today_count = db.execute(
            text("SELECT COUNT(*) FROM orders WHERE created_at >= :since"),
            {"since": today_dt},
        ).scalar()
        pending_count = db.execute(
            text("SELECT COUNT(*) FROM orders WHERE status IN ('pending', 'confirmed', 'packing', 'delivering')")
        ).scalar()
        total_orders = db.execute(text("SELECT COUNT(*) FROM orders")).scalar()

        answer = (
            f"Today: {today_count} orders. "
            f"Pending fulfillment: {pending_count}. "
            f"Total all-time: {total_orders}."
        )
        data = {"today": today_count, "pending": pending_count, "total": total_orders}

    else:
        result = db.execute(
            text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= :since AND status != 'cancelled"),
            {"since": today_dt},
        )
        today_sales = float(result.scalar())

        result = db.execute(text("SELECT COUNT(*) FROM products WHERE is_active = TRUE"))
        products_count = result.scalar()

        result = db.execute(text("SELECT COUNT(*) FROM members WHERE status = 'active'"))
        active_members = result.scalar()

        answer = (
            f"Here's your business overview: Today's sales ৳{today_sales:,.2f}, "
            f"{products_count} active products, {active_members} active members. "
            f"What specific area would you like to know about?"
        )
        data = {"today_sales": today_sales, "active_products": products_count, "active_members": active_members}

    follow_up = generate_follow_up_questions(query)

    return AskResponse(
        answer=answer,
        confidence=0.85,
        data=data,
        follow_up_questions=follow_up,
    )
