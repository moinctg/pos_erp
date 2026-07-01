from typing import Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import fetch_dict
from app.schemas import AskResponse
from app.services.qa import generate_follow_up_questions


def ask_with_llm(db: Session, query: str, context: Optional[dict] = None) -> AskResponse:
    try:
        from langchain_openai import ChatOpenAI
        from langchain.prompts import ChatPromptTemplate
        from langchain.schema import SystemMessage, HumanMessage
    except ImportError:
        from app.services.qa import ask_ai
        return ask_ai(db, query, context)

    today_sales = db.execute(
        text("SELECT COALESCE(SUM(total_amount), 0), COUNT(*) FROM orders WHERE created_at >= CURRENT_DATE AND status != 'cancelled")
    ).fetchone()
    month_sales = db.execute(
        text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE) AND status != 'cancelled")
    ).scalar() or 0
    total_members = db.execute(text("SELECT COUNT(*) FROM members")).scalar() or 0
    active_members = db.execute(text("SELECT COUNT(*) FROM members WHERE status = 'active'")).scalar() or 0
    total_products = db.execute(text("SELECT COUNT(*) FROM products WHERE is_active = TRUE")).scalar() or 0
    total_vendors = db.execute(text("SELECT COUNT(*) FROM vendors WHERE is_active = TRUE")).scalar() or 0
    low_stock = db.execute(text("SELECT COUNT(*) FROM inventory WHERE quantity <= reorder_level")).scalar() or 0
    total_orders = db.execute(text("SELECT COUNT(*) FROM orders WHERE status != 'cancelled")).scalar() or 0

    top_products = db.execute(
        text("""
            SELECT p.name, SUM(oi.quantity) as qty, SUM(oi.total_price) as rev
            FROM order_items oi JOIN products p ON oi.product_id = p.id
            JOIN orders o ON oi.order_id = o.id
            WHERE o.created_at >= DATE_TRUNC('month', CURRENT_DATE) AND o.status != 'cancelled'
            GROUP BY p.name ORDER BY qty DESC LIMIT 5
        """)
    ).fetchall()
    top_products_str = ", ".join([f"{r[0]}: {float(r[1]):.0f} units (৳{float(r[2]):,.0f})" for r in top_products]) if top_products else "No data"

    system_prompt = f"""You are an AI assistant for a Cooperative Society & Super Shop management system.
Answer business questions concisely using the provided context data.

Current Business Data:
- Today's Sales: ৳{float(today_sales[0]):,.2f} ({today_sales[1]} orders)
- Monthly Sales: ৳{float(month_sales):,.2f}
- Total Members: {total_members} ({active_members} active)
- Active Products: {total_products}
- Active Vendors: {total_vendors}
- Low Stock Items: {low_stock}
- Total Orders: {total_orders}
- Top Products This Month: {top_products_str}

Rules:
- Answer in 2-3 sentences maximum
- Use Bangladeshi Taka (৳) for currency
- Be helpful and data-driven
- If you don't have enough data, say so honestly
- Suggest one follow-up question at the end"""

    try:
        llm = ChatOpenAI(
            model=settings.OPENAI_MODEL,
            api_key=settings.OPENAI_API_KEY,
            temperature=0.3,
            max_tokens=300,
        )
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=query),
        ]
        response = llm.invoke(messages)
        answer = response.content.strip()
        confidence = 0.92

    except Exception:
        from app.services.qa import ask_ai
        fallback = ask_ai(db, query, context)
        answer = fallback.answer
        confidence = 0.7

    data = {
        "today_sales": float(today_sales[0]),
        "today_orders": today_sales[1],
        "month_sales": float(month_sales),
        "total_members": total_members,
        "active_members": active_members,
        "total_products": total_products,
        "low_stock": low_stock,
        "total_orders": total_orders,
    }
    follow_up = generate_follow_up_questions(query)

    return AskResponse(answer=answer, confidence=confidence, data=data, follow_up_questions=follow_up)
