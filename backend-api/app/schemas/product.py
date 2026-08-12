from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime
from uuid import UUID


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    image: Optional[str] = None
    icon: Optional[str] = Field(default=None, max_length=50)
    color: Optional[str] = Field(default=None, max_length=20)
    parent_id: Optional[str] = None
    sort_order: int = Field(default=0, ge=0)
    meta_title: Optional[str] = Field(default=None, max_length=200)
    meta_description: Optional[str] = Field(default=None, max_length=500)

    @field_validator("parent_id")
    @classmethod
    def empty_parent_to_none(cls, v):
        if v == "":
            return None
        return v


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    image: Optional[str] = None
    icon: Optional[str] = Field(default=None, max_length=50)
    color: Optional[str] = Field(default=None, max_length=20)
    parent_id: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = Field(default=None, ge=0)
    meta_title: Optional[str] = Field(default=None, max_length=200)
    meta_description: Optional[str] = Field(default=None, max_length=500)

    @field_validator("parent_id")
    @classmethod
    def empty_parent_to_none(cls, v):
        if v == "":
            return None
        return v


class CategoryResponse(BaseModel):
    id: UUID
    name: str
    slug: str
    description: Optional[str]
    image: Optional[str]
    icon: Optional[str]
    color: Optional[str]
    parent_id: Optional[UUID]
    is_active: bool
    sort_order: int
    meta_title: Optional[str]
    meta_description: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class CategoryListResponse(BaseModel):
    items: list[CategoryResponse]
    total: int


class BrandCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    image: Optional[str] = None


class BrandUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    image: Optional[str] = None
    is_active: Optional[bool] = None


class BrandResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    image: Optional[str]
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
    sku: Optional[str] = None
    barcode: Optional[str] = None
    name: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    product_type: str = Field(default="grocery", max_length=50)
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    brand_id: Optional[str] = None
    unit_id: Optional[str] = None
    purchase_price: float = Field(default=0.0, ge=0)
    selling_price: float = Field(default=0.0, ge=0)
    wholesale_price: Optional[float] = Field(default=0.0, ge=0)
    member_price: Optional[float] = Field(default=0.0, ge=0)
    discount_percent: float = Field(default=0.0, ge=0, le=100)
    tax_percent: float = Field(default=0.0, ge=0, le=100)
    min_stock_level: int = Field(default=0, ge=0)
    max_stock_level: int = Field(default=0, ge=0)
    reorder_point: int = Field(default=0, ge=0)
    reorder_quantity: int = Field(default=0, ge=0)
    has_expiry: bool = False
    has_serial: bool = False
    has_batch: bool = False
    is_digital: bool = False
    weight: Optional[float] = Field(default=None, ge=0)
    weight_unit: Optional[str] = None
    length: Optional[float] = Field(default=None, ge=0)
    width: Optional[float] = Field(default=None, ge=0)
    height: Optional[float] = Field(default=None, ge=0)
    dimension_unit: Optional[str] = None
    hs_code: Optional[str] = Field(default=None, max_length=50)
    origin_country: Optional[str] = Field(default=None, max_length=100)
    shelf_life_days: Optional[int] = Field(default=None, ge=0)
    storage_instructions: Optional[str] = None
    nutritional_info: Optional[str] = None
    ingredients: Optional[str] = None
    barcode_type: Optional[str] = Field(default="EAN13", max_length=20)
    moq: int = Field(default=1, ge=0)
    is_active: bool = True
    meta_title: Optional[str] = Field(default=None, max_length=200)
    meta_description: Optional[str] = Field(default=None, max_length=500)
    tags: Optional[str] = None
    image: Optional[str] = None
    images: Optional[list[str]] = None

    def model_post_init(self, __context):
        if self.category_id == "":
            self.category_id = None
        if self.subcategory_id == "":
            self.subcategory_id = None
        if self.brand_id == "":
            self.brand_id = None
        if self.unit_id == "":
            self.unit_id = None
        if self.barcode == "":
            self.barcode = None
        if self.weight_unit == "":
            self.weight_unit = None
        if self.dimension_unit == "":
            self.dimension_unit = None
        if self.origin_country == "":
            self.origin_country = None


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=500)
    sku: Optional[str] = None
    barcode: Optional[str] = None
    description: Optional[str] = None
    product_type: Optional[str] = Field(default=None, max_length=50)
    category_id: Optional[str] = None
    brand_id: Optional[str] = None
    unit_id: Optional[str] = None
    purchase_price: Optional[float] = Field(default=None, ge=0)
    selling_price: Optional[float] = Field(default=None, ge=0)
    wholesale_price: Optional[float] = Field(default=None, ge=0)
    member_price: Optional[float] = Field(default=None, ge=0)
    discount_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tax_percent: Optional[float] = Field(default=None, ge=0, le=100)
    min_stock_level: Optional[int] = Field(default=None, ge=0)
    max_stock_level: Optional[int] = Field(default=None, ge=0)
    reorder_point: Optional[int] = Field(default=None, ge=0)
    reorder_quantity: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None
    is_featured: Optional[bool] = None
    has_expiry: Optional[bool] = None
    has_serial: Optional[bool] = None
    has_batch: Optional[bool] = None
    is_digital: Optional[bool] = None
    weight: Optional[float] = Field(default=None, ge=0)
    weight_unit: Optional[str] = None
    length: Optional[float] = Field(default=None, ge=0)
    width: Optional[float] = Field(default=None, ge=0)
    height: Optional[float] = Field(default=None, ge=0)
    dimension_unit: Optional[str] = None
    hs_code: Optional[str] = Field(default=None, max_length=50)
    origin_country: Optional[str] = Field(default=None, max_length=100)
    shelf_life_days: Optional[int] = Field(default=None, ge=0)
    storage_instructions: Optional[str] = None
    nutritional_info: Optional[str] = None
    ingredients: Optional[str] = None
    barcode_type: Optional[str] = Field(default=None, max_length=20)
    moq: Optional[int] = Field(default=None, ge=0)
    meta_title: Optional[str] = Field(default=None, max_length=200)
    meta_description: Optional[str] = Field(default=None, max_length=500)
    tags: Optional[str] = None
    image: Optional[str] = None
    images: Optional[list[str]] = None

    def model_post_init(self, __context):
        if self.category_id == "":
            self.category_id = None
        if self.brand_id == "":
            self.brand_id = None
        if self.unit_id == "":
            self.unit_id = None
        if self.barcode == "":
            self.barcode = None
        if self.weight_unit == "":
            self.weight_unit = None
        if self.dimension_unit == "":
            self.dimension_unit = None
        if self.origin_country == "":
            self.origin_country = None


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
    images: Optional[list[str]] = None
    weight: Optional[float]
    weight_unit: Optional[str]
    vat_amount: Optional[float] = None
    reorder_point: Optional[int] = None
    reorder_quantity: Optional[int] = None
    is_digital: Optional[bool] = None
    has_serial: Optional[bool] = None
    has_batch: Optional[bool] = None
    length: Optional[float] = None
    width: Optional[float] = None
    height: Optional[float] = None
    dimension_unit: Optional[str] = None
    hs_code: Optional[str] = None
    origin_country: Optional[str] = None
    shelf_life_days: Optional[int] = None
    storage_instructions: Optional[str] = None
    nutritional_info: Optional[str] = None
    ingredients: Optional[str] = None
    barcode_type: Optional[str] = None
    moq: Optional[int] = None
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    tags: Optional[str] = None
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
    image: Optional[str] = None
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


class VariantMatrixCreate(BaseModel):
    attributes: dict[str, list[str]]
    base_selling_price: float = 0.0
    base_purchase_price: float = 0.0
    base_member_price: Optional[float] = None
    price_adjustments: Optional[dict[str, dict[str, float]]] = None


class VariantMatrixResponse(BaseModel):
    created: int
    variants: list


class ProductUOMCreate(BaseModel):
    uom_id: str
    factor: float = 1.0
    is_base: bool = False
    is_purchase_uom: bool = False
    selling_price: float = 0.0


class ProductUOMResponse(BaseModel):
    id: UUID
    product_id: UUID
    uom_id: UUID
    uom_name: Optional[str] = None
    uom_short: Optional[str] = None
    factor: float
    is_base: bool
    is_purchase_uom: bool
    selling_price: float
    created_at: datetime

    model_config = {"from_attributes": True}


class BulkPriceItem(BaseModel):
    sku: str
    selling_price: Optional[float] = None
    purchase_price: Optional[float] = None
    member_price: Optional[float] = None
    wholesale_price: Optional[float] = None


class BulkPriceUpdateRequest(BaseModel):
    items: list[BulkPriceItem]


class BulkPriceUpdateResponse(BaseModel):
    updated: int
    failed: list


class BOMCreate(BaseModel):
    component_id: str
    quantity: float = 1.0
    wastage_percent: float = 0.0
    notes: Optional[str] = None


class BOMResponse(BaseModel):
    id: UUID
    product_id: UUID
    component_id: UUID
    component_name: Optional[str] = None
    component_sku: Optional[str] = None
    quantity: float
    wastage_percent: float
    notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class BOMCheckResponse(BaseModel):
    product_id: str
    product_name: str
    product_sku: str
    can_make: int
    limiting_component: Optional[str] = None
    components: list
