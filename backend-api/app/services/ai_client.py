import httpx
from typing import Optional, Any
from app.core.config import settings

AI_BASE = settings.AI_SERVICE_URL


async def ask_ai(query: str, context: Optional[dict] = None) -> dict:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{AI_BASE}/ask",
                json={"query": query, "context": context or {}},
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return {}


async def get_sales_forecast(product_id: str, days: int = 90, forecast: int = 30) -> Optional[dict]:
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{AI_BASE}/forecast/sales",
                json={
                    "product_id": product_id,
                    "historical_days": days,
                    "forecast_days": forecast,
                },
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return None


async def get_inventory_forecast(product_id: str) -> Optional[dict]:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{AI_BASE}/forecast/inventory",
                json={"product_id": product_id},
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return None


async def get_critical_inventory(limit: int = 10) -> list:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                f"{AI_BASE}/forecast/inventory/critical",
                params={"limit": limit},
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return []


async def get_inventory_alerts() -> dict:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(f"{AI_BASE}/forecast/inventory/alerts")
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return {"total_critical": 0, "nearly_out_of_stock": 0, "out_of_stock": 0, "message": "AI service unavailable"}


async def get_supplier_recommendations(
    product_id: Optional[str] = None,
    category_id: Optional[str] = None,
    limit: int = 5,
) -> list:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{AI_BASE}/recommend/supplier",
                json={
                    "product_id": product_id,
                    "category_id": category_id,
                    "limit": limit,
                },
            )
            if resp.status_code == 200:
                data = resp.json()
                return data.get("recommendations", [])
    except Exception:
        pass
    return []


async def get_top_forecasts(limit: int = 5) -> list:
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{AI_BASE}/forecast/sales/top",
                params={"limit": limit},
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return []


async def get_seasonal_trends(product_id: str, months: int = 12) -> Optional[dict]:
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{AI_BASE}/forecast/seasonal",
                json={"product_id": product_id, "months": months},
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return None
