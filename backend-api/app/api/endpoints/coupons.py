from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.coupon import Coupon, DiscountType
from app.models.user import User

router = APIRouter(prefix="/coupons", tags=["Coupons"])


class CouponCreate(BaseModel):
    code: str
    discount_type: str
    discount_value: float
    min_purchase_amount: float = 0
    max_discount_amount: float | None = None
    valid_from: str
    valid_to: str
    usage_limit: int = 0
    description: str | None = None


@router.post("/", status_code=201)
async def create_coupon(
    data: CouponCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = await db.execute(select(Coupon).where(Coupon.code == data.code.upper()))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Coupon code already exists")

    coupon = Coupon(
        code=data.code.upper(),
        discount_type=DiscountType(data.discount_type),
        discount_value=data.discount_value,
        min_purchase_amount=data.min_purchase_amount,
        max_discount_amount=data.max_discount_amount,
        valid_from=datetime.fromisoformat(data.valid_from),
        valid_to=datetime.fromisoformat(data.valid_to),
        usage_limit=data.usage_limit,
        description=data.description,
    )
    db.add(coupon)
    await db.flush()
    await db.refresh(coupon)
    return {
        "id": str(coupon.id),
        "code": coupon.code,
        "discount_type": coupon.discount_type.value,
        "discount_value": coupon.discount_value,
        "min_purchase_amount": coupon.min_purchase_amount,
        "max_discount_amount": coupon.max_discount_amount,
        "valid_from": str(coupon.valid_from),
        "valid_to": str(coupon.valid_to),
        "is_active": coupon.is_active,
    }


@router.get("/")
async def list_coupons(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Coupon).order_by(Coupon.created_at.desc()))
    coupons = result.scalars().all()
    return [
        {
            "id": str(c.id),
            "code": c.code,
            "discount_type": c.discount_type.value,
            "discount_value": c.discount_value,
            "min_purchase_amount": c.min_purchase_amount,
            "max_discount_amount": c.max_discount_amount,
            "valid_from": str(c.valid_from),
            "valid_to": str(c.valid_to),
            "usage_limit": c.usage_limit,
            "used_count": c.used_count,
            "is_active": c.is_active,
            "description": c.description,
        }
        for c in coupons
    ]


@router.get("/validate")
async def validate_coupon(
    code: str = Query(...),
    cart_total: float = Query(0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Coupon).where(Coupon.code == code.upper()))
    coupon = result.scalar_one_or_none()

    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    if not coupon.is_active:
        raise HTTPException(status_code=400, detail="Coupon is inactive")
    now = datetime.now(timezone.utc)
    if now < coupon.valid_from:
        raise HTTPException(status_code=400, detail="Coupon is not yet valid")
    if now > coupon.valid_to:
        raise HTTPException(status_code=400, detail="Coupon has expired")
    if coupon.usage_limit > 0 and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached")
    if cart_total < coupon.min_purchase_amount:
        raise HTTPException(status_code=400, detail=f"Minimum purchase of {coupon.min_purchase_amount} required")

    discount = coupon.discount_value
    if coupon.discount_type == DiscountType.PERCENTAGE:
        discount = cart_total * coupon.discount_value / 100
    if coupon.max_discount_amount and discount > coupon.max_discount_amount:
        discount = coupon.max_discount_amount

    return {
        "valid": True,
        "code": coupon.code,
        "discount_type": coupon.discount_type.value,
        "discount_value": coupon.discount_value,
        "discount_amount": round(discount, 2),
        "description": coupon.description,
    }


@router.post("/{coupon_id}/toggle")
async def toggle_coupon(
    coupon_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Coupon).where(Coupon.id == coupon_id))
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    coupon.is_active = not coupon.is_active
    await db.flush()
    return {"message": f"Coupon {'activated' if coupon.is_active else 'deactivated'}"}


@router.delete("/{coupon_id}")
async def delete_coupon(
    coupon_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Coupon).where(Coupon.id == coupon_id))
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    await db.delete(coupon)
    await db.flush()
    return {"message": "Coupon deleted"}
