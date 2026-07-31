from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone
from uuid import UUID

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.promotion import Promotion, PromotionType, PromotionApplyTo, PromotionProduct, PromotionCategory, TieredPricing
from app.models.coupon import Coupon, DiscountType
from app.schemas.promotion import (
    PromotionCreate, PromotionUpdate, PromotionResponse,
    TieredPricingCreate, TieredPricingUpdate, TieredPricingResponse,
    ValidatePromotionRequest, ValidatePromotionResponse,
)

router = APIRouter(prefix="/promotions", tags=["Promotions"])


async def _build_promotion_response(p: Promotion) -> dict:
    return {
        "id": str(p.id),
        "name": p.name,
        "description": p.description,
        "promotion_type": p.promotion_type.value if p.promotion_type else None,
        "discount_value": p.discount_value,
        "max_discount_amount": p.max_discount_amount,
        "min_purchase_amount": p.min_purchase_amount,
        "apply_to": p.apply_to.value if p.apply_to else None,
        "valid_from": p.valid_from.isoformat() if p.valid_from else None,
        "valid_to": p.valid_to.isoformat() if p.valid_to else None,
        "usage_limit": p.usage_limit,
        "used_count": p.used_count,
        "is_active": p.is_active,
        "bogo_buy_quantity": p.bogo_buy_quantity,
        "bogo_free_quantity": p.bogo_free_quantity,
        "product_ids": [str(pp.product_id) for pp in p.products],
        "category_ids": [str(pc.category_id) for pc in p.categories],
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@router.get("/")
async def list_promotions(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    is_active: bool = Query(None),
    promotion_type: str = Query(None),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = select(Promotion).options(
        selectinload(Promotion.products), selectinload(Promotion.categories)
    )
    if is_active is not None:
        q = q.where(Promotion.is_active == is_active)
    if promotion_type:
        q = q.where(Promotion.promotion_type == promotion_type)
    if search:
        q = q.where(Promotion.name.ilike(f"%{search}%"))
    total = (await db.execute(select(select(Promotion).offset(None).limit(None).subquery().c.id))).scalar() or 0
    result = await db.execute(q.order_by(Promotion.created_at.desc()).offset((page - 1) * size).limit(size))
    items = result.scalars().all()
    return {"items": [await _build_promotion_response(p) for p in items], "total": total, "page": page, "size": size}


@router.get("/active")
async def get_active_promotions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(Promotion).options(
            selectinload(Promotion.products), selectinload(Promotion.categories)
        ).where(
            Promotion.is_active == True,
            Promotion.valid_from <= now,
            Promotion.valid_to >= now,
        ).order_by(Promotion.created_at.desc())
    )
    items = result.scalars().all()
    return [await _build_promotion_response(p) for p in items]


@router.post("/")
async def create_promotion(
    data: PromotionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    promo = Promotion(
        name=data.name,
        description=data.description,
        promotion_type=PromotionType(data.promotion_type),
        discount_value=data.discount_value,
        max_discount_amount=data.max_discount_amount,
        min_purchase_amount=data.min_purchase_amount,
        apply_to=PromotionApplyTo(data.apply_to),
        valid_from=datetime.fromisoformat(data.valid_from) if isinstance(data.valid_from, str) else data.valid_from,
        valid_to=datetime.fromisoformat(data.valid_to) if isinstance(data.valid_to, str) else data.valid_to,
        usage_limit=data.usage_limit,
        bogo_buy_quantity=data.bogo_buy_quantity,
        bogo_free_quantity=data.bogo_free_quantity,
    )
    db.add(promo)
    await db.flush()
    for pid in data.product_ids:
        db.add(PromotionProduct(promotion_id=promo.id, product_id=pid))
    for cid in data.category_ids:
        db.add(PromotionCategory(promotion_id=promo.id, category_id=cid))
    await db.flush()
    result = await db.execute(
        select(Promotion).options(
            selectinload(Promotion.products), selectinload(Promotion.categories)
        ).where(Promotion.id == promo.id)
    )
    return await _build_promotion_response(result.scalar_one())


@router.get("/{promo_id}")
async def get_promotion(
    promo_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Promotion).options(
            selectinload(Promotion.products), selectinload(Promotion.categories)
        ).where(Promotion.id == promo_id)
    )
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(404, "Promotion not found")
    return await _build_promotion_response(promo)


@router.put("/{promo_id}")
async def update_promotion(
    promo_id: str,
    data: PromotionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Promotion).where(Promotion.id == promo_id))
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(404, "Promotion not found")
    update_data = data.model_dump(exclude_unset=True)
    if "valid_from" in update_data and isinstance(update_data["valid_from"], str):
        update_data["valid_from"] = datetime.fromisoformat(update_data["valid_from"])
    if "valid_to" in update_data and isinstance(update_data["valid_to"], str):
        update_data["valid_to"] = datetime.fromisoformat(update_data["valid_to"])
    if "promotion_type" in update_data and isinstance(update_data["promotion_type"], str):
        update_data["promotion_type"] = PromotionType(update_data["promotion_type"])
    if "apply_to" in update_data and isinstance(update_data["apply_to"], str):
        update_data["apply_to"] = PromotionApplyTo(update_data["apply_to"])
    for key, val in update_data.items():
        if key in ("product_ids", "category_ids"):
            continue
        setattr(promo, key, val)
    await db.flush()
    if "product_ids" in update_data:
        existing = await db.execute(select(PromotionProduct).where(PromotionProduct.promotion_id == promo.id))
        for ep in existing.scalars().all():
            await db.delete(ep)
        for pid in update_data["product_ids"]:
            db.add(PromotionProduct(promotion_id=promo.id, product_id=pid))
        await db.flush()
    if "category_ids" in update_data:
        existing = await db.execute(select(PromotionCategory).where(PromotionCategory.promotion_id == promo.id))
        for ec in existing.scalars().all():
            await db.delete(ec)
        for cid in update_data["category_ids"]:
            db.add(PromotionCategory(promotion_id=promo.id, category_id=cid))
        await db.flush()
    result = await db.execute(
        select(Promotion).options(
            selectinload(Promotion.products), selectinload(Promotion.categories)
        ).where(Promotion.id == promo.id)
    )
    return await _build_promotion_response(result.scalar_one())


@router.delete("/{promo_id}")
async def delete_promotion(
    promo_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Promotion).where(Promotion.id == promo_id))
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(404, "Promotion not found")
    await db.delete(promo)
    await db.flush()
    return {"message": "Promotion deleted"}


@router.post("/{promo_id}/toggle")
async def toggle_promotion(
    promo_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Promotion).where(Promotion.id == promo_id))
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(404, "Promotion not found")
    promo.is_active = not promo.is_active
    await db.flush()
    return {"is_active": promo.is_active, "message": f"Promotion {'activated' if promo.is_active else 'deactivated'}"}


@router.post("/validate")
async def validate_promotion(
    data: ValidatePromotionRequest,
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(Promotion).where(
            Promotion.is_active == True,
            Promotion.valid_from <= now,
            Promotion.valid_to >= now,
        )
    )
    promotions = result.scalars().all()
    if not promotions:
        return ValidatePromotionResponse(discount_amount=0, items_discounted=[])
    best = None
    best_discount = 0
    for promo in promotions:
        if promo.min_purchase_amount and data.cart_total < promo.min_purchase_amount:
            continue
        if promo.usage_limit > 0 and promo.used_count >= promo.usage_limit:
            continue
        discount = 0
        if promo.promotion_type == PromotionType.PERCENTAGE_DISCOUNT:
            discount = data.cart_total * (promo.discount_value / 100)
            if promo.max_discount_amount:
                discount = min(discount, promo.max_discount_amount)
        elif promo.promotion_type == PromotionType.FIXED_DISCOUNT:
            discount = promo.discount_value
        if discount > best_discount:
            best_discount = discount
            best = promo
    if not best:
        return ValidatePromotionResponse(discount_amount=0, items_discounted=[])
    return ValidatePromotionResponse(
        promotion_id=str(best.id),
        promotion_name=best.name,
        discount_amount=best_discount,
        discount_type=best.promotion_type.value if best.promotion_type else None,
        description=best.description,
        items_discounted=data.cart_items,
    )


# ─── Tiered Pricing ───


@router.get("/tiered-pricing")
async def list_tiered_pricing(
    product_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = select(TieredPricing).order_by(TieredPricing.min_quantity)
    if product_id:
        q = q.where(TieredPricing.product_id == product_id)
    result = await db.execute(q)
    items = result.scalars().all()
    return items


@router.post("/tiered-pricing")
async def create_tiered_pricing(
    data: TieredPricingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tp = TieredPricing(
        product_id=data.product_id,
        min_quantity=data.min_quantity,
        max_quantity=data.max_quantity,
        unit_price=data.unit_price,
        discount_percent=data.discount_percent,
    )
    db.add(tp)
    await db.flush()
    await db.refresh(tp)
    return tp


@router.put("/tiered-pricing/{tp_id}")
async def update_tiered_pricing(
    tp_id: str,
    data: TieredPricingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(TieredPricing).where(TieredPricing.id == tp_id))
    tp = result.scalar_one_or_none()
    if not tp:
        raise HTTPException(404, "Tiered pricing not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(tp, key, val)
    await db.flush()
    await db.refresh(tp)
    return tp


@router.delete("/tiered-pricing/{tp_id}")
async def delete_tiered_pricing(
    tp_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(TieredPricing).where(TieredPricing.id == tp_id))
    tp = result.scalar_one_or_none()
    if not tp:
        raise HTTPException(404, "Tiered pricing not found")
    await db.delete(tp)
    await db.flush()
    return {"message": "Tiered pricing deleted"}


@router.get("/validate-coupon/{code}")
async def validate_coupon_code(
    code: str,
    cart_total: float = Query(0),
    db: AsyncSession = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(Coupon).where(
            Coupon.code == code,
            Coupon.is_active == True,
            Coupon.valid_from <= now,
            Coupon.valid_to >= now,
        )
    )
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(404, "Invalid or expired coupon code")
    if coupon.usage_limit > 0 and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(400, "Coupon usage limit reached")
    if coupon.min_purchase_amount and cart_total < coupon.min_purchase_amount:
        raise HTTPException(400, f"Minimum purchase amount of {coupon.min_purchase_amount} required")
    discount = 0
    if coupon.discount_type == DiscountType.PERCENTAGE:
        discount = cart_total * (coupon.discount_value / 100)
        if coupon.max_discount_amount:
            discount = min(discount, coupon.max_discount_amount)
    else:
        discount = coupon.discount_value
    return {
        "valid": True,
        "code": coupon.code,
        "discount_type": coupon.discount_type.value,
        "discount_value": coupon.discount_value,
        "discount_amount": round(discount, 2),
        "description": coupon.description,
    }
