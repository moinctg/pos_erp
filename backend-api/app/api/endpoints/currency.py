import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.currency import FXRate, CurrencyCode
from app.models.user import User

logger = logging.getLogger("pos_erp.currency")
router = APIRouter(prefix="/currency", tags=["Multi-Currency"])


class FXRateCreate(BaseModel):
    base_currency: str
    target_currency: str
    rate: float
    source: str = "manual"


@router.get("/rates")
async def list_rates(
    base: str = Query("BDT"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(FXRate)
        .where(FXRate.base_currency == CurrencyCode(base), FXRate.is_active == True)
        .order_by(desc(FXRate.updated_at))
    )
    return [
        {
            "id": str(r.id),
            "base": r.base_currency.value,
            "target": r.target_currency.value,
            "rate": r.rate,
            "source": r.source,
            "updated_at": str(r.updated_at),
        }
        for r in result.scalars().all()
    ]


@router.post("/rates", status_code=201)
async def create_rate(
    data: FXRateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rate = FXRate(
        base_currency=CurrencyCode(data.base_currency),
        target_currency=CurrencyCode(data.target_currency),
        rate=data.rate,
        source=data.source,
    )
    db.add(rate)
    await db.flush()
    await db.refresh(rate)
    return {
        "id": str(rate.id),
        "base": rate.base_currency.value,
        "target": rate.target_currency.value,
        "rate": rate.rate,
        "source": rate.source,
    }


@router.post("/rates/fetch")
async def fetch_live_rates(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    import httpx
    base = "BDT"
    targets = [c for c in CurrencyCode if c.value != base]

    try:
        # Note: exchangerate-api.com free plan - replace with your key in production
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"https://api.exchangerate-api.com/v4/latest/{base}",
                timeout=10,
            )
            data = resp.json()
            rates_data = data.get("rates", {})
    except Exception as e:
        logger.warning(f"Failed to fetch live rates: {e}")
        raise HTTPException(status_code=502, detail="Failed to fetch live exchange rates")

    created = []
    for target in targets:
        if target.value in rates_data:
            rate_val = rates_data[target.value]
            fx = FXRate(
                base_currency=CurrencyCode(base),
                target_currency=target,
                rate=1.0 / rate_val if rate_val > 0 else 0,
                source="exchangerate-api",
            )
            db.add(fx)
            created.append({"base": base, "target": target.value, "rate": 1.0 / rate_val})

    await db.flush()
    return {"message": f"Fetched {len(created)} live rates", "rates": created}


@router.get("/convert")
async def convert_currency(
    amount: float = Query(...),
    from_currency: str = Query("USD"),
    to_currency: str = Query("BDT"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rate = await db.execute(
        select(FXRate)
        .where(
            FXRate.base_currency == CurrencyCode(from_currency),
            FXRate.target_currency == CurrencyCode(to_currency),
            FXRate.is_active == True,
        )
        .order_by(desc(FXRate.updated_at))
        .limit(1)
    )
    rate = rate.scalar_one_or_none()
    if not rate:
        # Try inverse
        inverse = await db.execute(
            select(FXRate)
            .where(
                FXRate.base_currency == CurrencyCode(to_currency),
                FXRate.target_currency == CurrencyCode(from_currency),
                FXRate.is_active == True,
            )
            .order_by(desc(FXRate.updated_at))
            .limit(1)
        )
        inverse = inverse.scalar_one_or_none()
        if not inverse:
            raise HTTPException(status_code=404, detail="No rate found for this pair")
        converted = amount / inverse.rate
        return {
            "from": from_currency,
            "to": to_currency,
            "amount": amount,
            "converted": round(converted, 2),
            "rate": round(1.0 / inverse.rate, 6),
        }

    converted = amount * rate.rate
    return {
        "from": from_currency,
        "to": to_currency,
        "amount": amount,
        "converted": round(converted, 2),
        "rate": rate.rate,
    }
