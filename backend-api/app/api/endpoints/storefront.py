from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from uuid import UUID

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.user import User
from app.models.storefront import StoreBanner, FlashSaleConfig, FlashSaleItem
from app.models.product import Product
from app.schemas.storefront import (
    StoreBannerCreate, StoreBannerUpdate, StoreBannerResponse,
    FlashSaleConfigCreate, FlashSaleConfigUpdate,
    FlashSaleItemCreate, FlashSaleItemUpdate,
    FlashSaleConfigResponse, FlashSaleItemResponse,
)

router = APIRouter(prefix="/storefront", tags=["Storefront"])


# ---------------- Banners ----------------

@router.get("/banners", response_model=list[StoreBannerResponse])
async def list_banners(
    section: str = Query(None),
    is_active: bool = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:read")),
):
    q = select(StoreBanner)
    if section:
        q = q.where(StoreBanner.section == section)
    if is_active is not None:
        q = q.where(StoreBanner.is_active == is_active)
    result = await db.execute(q.order_by(StoreBanner.sort_order.asc(), StoreBanner.created_at.desc()))
    return result.scalars().all()


@router.post("/banners", response_model=StoreBannerResponse, status_code=201)
async def create_banner(
    data: StoreBannerCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:write")),
):
    banner = StoreBanner(
        section=data.section,
        title=data.title,
        subtitle=data.subtitle,
        cta_text=data.cta_text,
        link=data.link,
        bg=data.bg,
        accent=data.accent,
        emoji=data.emoji,
        decor_emojis=",".join(data.decor_emojis) if data.decor_emojis else None,
        is_active=data.is_active,
        sort_order=data.sort_order,
    )
    db.add(banner)
    await db.flush()
    await db.refresh(banner)
    return banner


@router.put("/banners/{banner_id}", response_model=StoreBannerResponse)
async def update_banner(
    banner_id: UUID,
    data: StoreBannerUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:write")),
):
    result = await db.execute(select(StoreBanner).where(StoreBanner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")

    updates = data.model_dump(exclude_unset=True)
    if "decor_emojis" in updates:
        updates["decor_emojis"] = ",".join(data.decor_emojis) if data.decor_emojis else None
    for key, value in updates.items():
        setattr(banner, key, value)
    await db.flush()
    await db.refresh(banner)
    return banner


@router.delete("/banners/{banner_id}")
async def delete_banner(
    banner_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:delete")),
):
    result = await db.execute(select(StoreBanner).where(StoreBanner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    await db.delete(banner)
    await db.flush()
    return {"message": "Banner deleted"}


# ---------------- Flash Sale ----------------

@router.get("/flash-sale", response_model=FlashSaleConfigResponse)
async def get_flash_sale(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:read")),
):
    result = await db.execute(
        select(FlashSaleConfig).order_by(FlashSaleConfig.created_at.desc()).limit(1)
    )
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="No flash sale configured")
    return _build_flash_sale_config(db, config)


async def _build_flash_sale_config(db: AsyncSession, config: FlashSaleConfig) -> dict:
    items_result = await db.execute(
        select(FlashSaleItem).where(FlashSaleItem.config_id == config.id).order_by(FlashSaleItem.sort_order.asc())
    )
    items = items_result.scalars().all()
    item_list = []
    for it in items:
        p = (await db.execute(select(Product).where(Product.id == it.product_id))).scalar_one_or_none()
        item_list.append({
            "id": it.id,
            "product_id": it.product_id,
            "product_name": p.name if p else None,
            "sku": p.sku if p else None,
            "selling_price": p.selling_price if p else None,
            "member_price": p.member_price if p else None,
            "flash_price": it.flash_price,
            "stock": it.stock,
            "total_stock": it.total_stock,
            "is_active": it.is_active,
            "sort_order": it.sort_order,
            "created_at": it.created_at,
        })
    return {
        "id": config.id,
        "ends_at": config.ends_at,
        "is_active": config.is_active,
        "items": item_list,
    }


@router.post("/flash-sale", response_model=FlashSaleConfigResponse, status_code=201)
async def create_flash_sale(
    data: FlashSaleConfigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:write")),
):
    config = FlashSaleConfig(
        ends_at=datetime.fromisoformat(data.ends_at) if isinstance(data.ends_at, str) else data.ends_at,
        is_active=data.is_active,
    )
    db.add(config)
    await db.flush()
    await db.refresh(config)
    return await _build_flash_sale_config(db, config)


@router.put("/flash-sale/{config_id}", response_model=FlashSaleConfigResponse)
async def update_flash_sale(
    config_id: UUID,
    data: FlashSaleConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:write")),
):
    result = await db.execute(select(FlashSaleConfig).where(FlashSaleConfig.id == config_id))
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="Flash sale not found")
    if data.ends_at is not None:
        config.ends_at = datetime.fromisoformat(data.ends_at) if isinstance(data.ends_at, str) else data.ends_at
    if data.is_active is not None:
        config.is_active = data.is_active
    await db.flush()
    return await _build_flash_sale_config(db, config)


@router.delete("/flash-sale/{config_id}")
async def delete_flash_sale(
    config_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:delete")),
):
    result = await db.execute(select(FlashSaleConfig).where(FlashSaleConfig.id == config_id))
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="Flash sale not found")
    await db.delete(config)
    await db.flush()
    return {"message": "Flash sale deleted"}


@router.post("/flash-sale/{config_id}/items", response_model=FlashSaleItemResponse, status_code=201)
async def add_flash_sale_item(
    config_id: UUID,
    data: FlashSaleItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:write")),
):
    result = await db.execute(select(FlashSaleConfig).where(FlashSaleConfig.id == config_id))
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="Flash sale not found")

    product_result = await db.execute(select(Product).where(Product.id == data.product_id))
    if not product_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    item = FlashSaleItem(
        config_id=config_id,
        product_id=data.product_id,
        flash_price=data.flash_price,
        stock=data.stock,
        total_stock=data.total_stock,
        is_active=data.is_active,
        sort_order=data.sort_order,
    )
    db.add(item)
    await db.flush()
    await db.refresh(item)
    p = (await db.execute(select(Product).where(Product.id == item.product_id))).scalar_one_or_none()
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_name": p.name if p else None,
        "sku": p.sku if p else None,
        "selling_price": p.selling_price if p else None,
        "member_price": p.member_price if p else None,
        "flash_price": item.flash_price,
        "stock": item.stock,
        "total_stock": item.total_stock,
        "is_active": item.is_active,
        "sort_order": item.sort_order,
        "created_at": item.created_at,
    }


@router.put("/flash-sale/items/{item_id}", response_model=FlashSaleItemResponse)
async def update_flash_sale_item(
    item_id: UUID,
    data: FlashSaleItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:write")),
):
    result = await db.execute(select(FlashSaleItem).where(FlashSaleItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Flash sale item not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    await db.flush()
    await db.refresh(item)
    p = (await db.execute(select(Product).where(Product.id == item.product_id))).scalar_one_or_none()
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_name": p.name if p else None,
        "sku": p.sku if p else None,
        "selling_price": p.selling_price if p else None,
        "member_price": p.member_price if p else None,
        "flash_price": item.flash_price,
        "stock": item.stock,
        "total_stock": item.total_stock,
        "is_active": item.is_active,
        "sort_order": item.sort_order,
        "created_at": item.created_at,
    }


@router.delete("/flash-sale/items/{item_id}")
async def delete_flash_sale_item(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("promotion:delete")),
):
    result = await db.execute(select(FlashSaleItem).where(FlashSaleItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Flash sale item not found")
    await db.delete(item)
    await db.flush()
    return {"message": "Flash sale item deleted"}
