from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID


class StoreBannerCreate(BaseModel):
    section: str = "hero"
    title: str
    subtitle: Optional[str] = None
    cta_text: Optional[str] = None
    link: Optional[str] = None
    bg: Optional[str] = None
    accent: Optional[str] = None
    emoji: Optional[str] = None
    decor_emojis: Optional[list[str]] = None
    is_active: bool = True
    sort_order: int = 0


class StoreBannerUpdate(BaseModel):
    section: Optional[str] = None
    title: Optional[str] = None
    subtitle: Optional[str] = None
    cta_text: Optional[str] = None
    link: Optional[str] = None
    bg: Optional[str] = None
    accent: Optional[str] = None
    emoji: Optional[str] = None
    decor_emojis: Optional[list[str]] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class StoreBannerResponse(BaseModel):
    id: UUID
    section: str
    title: str
    subtitle: Optional[str]
    cta_text: Optional[str]
    link: Optional[str]
    bg: Optional[str]
    accent: Optional[str]
    emoji: Optional[str]
    decor_emojis: list[str] = []
    is_active: bool
    sort_order: int
    created_at: datetime

    model_config = {"from_attributes": True}


class FlashSaleConfigCreate(BaseModel):
    ends_at: str
    is_active: bool = True


class FlashSaleConfigUpdate(BaseModel):
    ends_at: Optional[str] = None
    is_active: Optional[bool] = None


class FlashSaleItemCreate(BaseModel):
    product_id: str
    flash_price: Optional[float] = Field(default=None, ge=0)
    stock: float = 0
    total_stock: float = 0
    is_active: bool = True
    sort_order: int = 0


class FlashSaleItemUpdate(BaseModel):
    flash_price: Optional[float] = Field(default=None, ge=0)
    stock: Optional[float] = None
    total_stock: Optional[float] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class FlashSaleItemResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: Optional[str] = None
    sku: Optional[str] = None
    selling_price: Optional[float] = None
    member_price: Optional[float] = None
    flash_price: Optional[float]
    stock: float
    total_stock: float
    is_active: bool
    sort_order: int
    created_at: datetime

    model_config = {"from_attributes": True}


class FlashSaleConfigResponse(BaseModel):
    id: UUID
    ends_at: datetime
    is_active: bool
    items: list[FlashSaleItemResponse] = []

    model_config = {"from_attributes": True}
