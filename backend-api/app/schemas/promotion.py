from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class PromotionCreate(BaseModel):
    name: str
    description: Optional[str] = None
    promotion_type: str
    discount_value: float
    max_discount_amount: Optional[float] = None
    min_purchase_amount: float = 0
    apply_to: str = "all_products"
    valid_from: str
    valid_to: str
    usage_limit: int = 0
    product_ids: list[str] = []
    category_ids: list[str] = []
    bogo_buy_quantity: Optional[int] = None
    bogo_free_quantity: Optional[int] = None


class PromotionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    discount_value: Optional[float] = None
    max_discount_amount: Optional[float] = None
    min_purchase_amount: Optional[float] = None
    valid_from: Optional[str] = None
    valid_to: Optional[str] = None
    usage_limit: Optional[int] = None
    is_active: Optional[bool] = None
    product_ids: Optional[list[str]] = None
    category_ids: Optional[list[str]] = None
    bogo_buy_quantity: Optional[int] = None
    bogo_free_quantity: Optional[int] = None


class PromotionResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    promotion_type: str
    discount_value: float
    max_discount_amount: Optional[float]
    min_purchase_amount: float
    apply_to: str
    valid_from: datetime
    valid_to: datetime
    usage_limit: int
    used_count: int
    is_active: bool
    bogo_buy_quantity: Optional[int]
    bogo_free_quantity: Optional[int]
    product_ids: list[str] = []
    category_ids: list[str] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class TieredPricingCreate(BaseModel):
    product_id: str
    min_quantity: float
    max_quantity: Optional[float] = None
    unit_price: Optional[float] = None
    discount_percent: Optional[float] = None


class TieredPricingUpdate(BaseModel):
    min_quantity: Optional[float] = None
    max_quantity: Optional[float] = None
    unit_price: Optional[float] = None
    discount_percent: Optional[float] = None
    is_active: Optional[bool] = None


class TieredPricingResponse(BaseModel):
    id: UUID
    product_id: UUID
    min_quantity: float
    max_quantity: Optional[float]
    unit_price: Optional[float]
    discount_percent: Optional[float]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ValidatePromotionRequest(BaseModel):
    cart_items: list[dict]
    cart_total: float = 0
    member_id: Optional[str] = None


class ValidatePromotionResponse(BaseModel):
    promotion_id: Optional[str] = None
    promotion_name: Optional[str] = None
    discount_amount: float = 0
    discount_type: Optional[str] = None
    description: Optional[str] = None
    items_discounted: list[dict] = []
