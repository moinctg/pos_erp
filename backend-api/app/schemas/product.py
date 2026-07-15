from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    sort_order: int = 0


class CategoryResponse(BaseModel):
    id: UUID
    name: str
    slug: str
    description: Optional[str]
    image: Optional[str]
    is_active: bool
    sort_order: int
    created_at: datetime

    model_config = {"from_attributes": True}


class CategoryListResponse(BaseModel):
    items: list[CategoryResponse]
    total: int


class BrandCreate(BaseModel):
    name: str
    description: Optional[str] = None


class BrandResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    is_active: bool

    model_config = {"from_attributes": True}


class UnitCreate(BaseModel):
    name: str
    short_name: str


class UnitResponse(BaseModel):
    id: UUID
    name: str
    short_name: str

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    sku: str
    barcode: Optional[str] = None
    name: str
    description: Optional[str] = None
    product_type: str = "grocery"
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    brand_id: Optional[str] = None
    unit_id: Optional[str] = None
    purchase_price: float = 0.0
    selling_price: float = 0.0
    wholesale_price: Optional[float] = 0.0
    member_price: Optional[float] = 0.0
    discount_percent: float = 0.0
    tax_percent: float = 0.0
    min_stock_level: int = 0
    max_stock_level: int = 0
    has_expiry: bool = False
    weight: Optional[float] = None
    weight_unit: Optional[str] = None


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    product_type: Optional[str] = None
    category_id: Optional[str] = None
    brand_id: Optional[str] = None
    unit_id: Optional[str] = None
    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    wholesale_price: Optional[float] = None
    member_price: Optional[float] = None
    discount_percent: Optional[float] = None
    min_stock_level: Optional[int] = None
    max_stock_level: Optional[int] = None
    is_active: Optional[bool] = None


class ProductResponse(BaseModel):
    id: UUID
    sku: str
    barcode: Optional[str]
    name: str
    slug: str
    description: Optional[str]
    product_type: str
    category_id: Optional[UUID]
    brand_id: Optional[UUID]
    unit_id: Optional[UUID]
    purchase_price: float
    selling_price: float
    wholesale_price: float
    member_price: float
    discount_percent: float
    tax_percent: float
    min_stock_level: int
    max_stock_level: int
    is_active: bool
    has_expiry: bool
    image: Optional[str] = None
    weight: Optional[float]
    weight_unit: Optional[str]
    created_at: datetime
    category: Optional[CategoryResponse] = None
    brand: Optional[BrandResponse] = None
    unit_name: Optional[str] = None
    current_stock: Optional[float] = 0

    model_config = {"from_attributes": True}


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    size: int


class VariantCreate(BaseModel):
    sku: str
    barcode: Optional[str] = None
    name: str
    attribute1_name: Optional[str] = None
    attribute1_value: Optional[str] = None
    attribute2_name: Optional[str] = None
    attribute2_value: Optional[str] = None
    attribute3_name: Optional[str] = None
    attribute3_value: Optional[str] = None
    purchase_price: float = 0.0
    selling_price: float = 0.0
    member_price: Optional[float] = 0.0
    wholesale_price: Optional[float] = 0.0
    quantity: float = 0.0
    sort_order: int = 0


class VariantResponse(BaseModel):
    id: UUID
    product_id: UUID
    sku: str
    barcode: Optional[str]
    name: str
    attribute1_name: Optional[str]
    attribute1_value: Optional[str]
    attribute2_name: Optional[str]
    attribute2_value: Optional[str]
    attribute3_name: Optional[str]
    attribute3_value: Optional[str]
    purchase_price: float
    selling_price: float
    member_price: float
    wholesale_price: float
    quantity: float
    is_active: bool
    image: Optional[str]
    sort_order: int
    created_at: datetime

    model_config = {"from_attributes": True}
