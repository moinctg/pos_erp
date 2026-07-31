import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class ProductType(str, enum.Enum):
    GROCERY = "grocery"
    VEGETABLE = "vegetable"
    FISH = "fish"
    MEAT = "meat"
    HOUSEHOLD = "household"
    ELECTRONICS = "electronics"
    OTHER = "other"


class Category(Base):
    __tablename__ = "categories"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False, index=True)
    slug = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    image = Column(String(500), nullable=True)
    icon = Column(String(50), nullable=True)
    color = Column(String(20), nullable=True)
    parent_id = Column(UUID(as_uuid=True), ForeignKey("categories.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    meta_title = Column(String(255), nullable=True)
    meta_description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    subcategories = relationship("SubCategory", back_populates="category", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="category")
    children = relationship("Category", backref="parent", remote_side="Category.id")


class SubCategory(Base):
    __tablename__ = "subcategories"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    category_id = Column(UUID(as_uuid=True), ForeignKey("categories.id"), nullable=False)
    name = Column(String(255), nullable=False)
    slug = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)

    category = relationship("Category", back_populates="subcategories")
    products = relationship("Product", back_populates="subcategory")


class Brand(Base):
    __tablename__ = "brands"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    image = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)

    products = relationship("Product", back_populates="brand")


class Unit(Base):
    __tablename__ = "units"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(50), unique=True, nullable=False)
    short_name = Column(String(10), nullable=False)


class Product(Base):
    __tablename__ = "products"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sku = Column(String(50), unique=True, nullable=False, index=True)
    barcode = Column(String(100), unique=True, nullable=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    slug = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    product_type = Column(SAEnum(ProductType, values_callable=lambda x: [e.value for e in x]), default=ProductType.GROCERY)

    category_id = Column(UUID(as_uuid=True), ForeignKey("categories.id"), nullable=True)
    subcategory_id = Column(UUID(as_uuid=True), ForeignKey("subcategories.id"), nullable=True)
    brand_id = Column(UUID(as_uuid=True), ForeignKey("brands.id"), nullable=True)
    unit_id = Column(UUID(as_uuid=True), ForeignKey("units.id"), nullable=True)

    purchase_price = Column(Float, default=0.0)
    selling_price = Column(Float, default=0.0)
    wholesale_price = Column(Float, default=0.0)
    member_price = Column(Float, default=0.0)
    discount_percent = Column(Float, default=0.0)
    tax_percent = Column(Float, default=0.0)
    vat_amount = Column(Float, default=0.0)

    min_stock_level = Column(Integer, default=0)
    max_stock_level = Column(Integer, default=0)
    reorder_point = Column(Integer, default=0)
    reorder_quantity = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    is_featured = Column(Boolean, default=False)
    is_digital = Column(Boolean, default=False)
    has_expiry = Column(Boolean, default=False)
    has_serial = Column(Boolean, default=False)
    has_batch = Column(Boolean, default=False)
    image = Column(String(500), nullable=True)
    images = Column(Text, nullable=True)

    weight = Column(Float, nullable=True)
    weight_unit = Column(String(10), nullable=True)
    length = Column(Float, nullable=True)
    width = Column(Float, nullable=True)
    height = Column(Float, nullable=True)
    dimension_unit = Column(String(10), nullable=True)

    hs_code = Column(String(50), nullable=True)
    origin_country = Column(String(100), nullable=True)
    shelf_life_days = Column(Integer, nullable=True)
    storage_instructions = Column(Text, nullable=True)
    nutritional_info = Column(Text, nullable=True)
    ingredients = Column(Text, nullable=True)
    barcode_type = Column(String(20), nullable=True, default="EAN13")
    moq = Column(Integer, default=1)

    meta_title = Column(String(255), nullable=True)
    meta_description = Column(Text, nullable=True)
    tags = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    category = relationship("Category", back_populates="products")
    subcategory = relationship("SubCategory", back_populates="products")
    brand = relationship("Brand", back_populates="products")
    unit = relationship("Unit")

    inventory = relationship("Inventory", back_populates="product", uselist=False, cascade="all, delete-orphan")
    batches = relationship("Batch", back_populates="product", cascade="all, delete-orphan")
    vendor_products = relationship("VendorProduct", back_populates="product", cascade="all, delete-orphan")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")


class ProductBOM(Base):
    __tablename__ = "product_boms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False, index=True)
    component_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    quantity = Column(Float, default=1.0)
    wastage_percent = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", foreign_keys=[product_id], backref="bom_products")
    component = relationship("Product", foreign_keys=[component_id], backref="bom_components")


class ProductUOM(Base):
    __tablename__ = "product_uoms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    uom_id = Column(UUID(as_uuid=True), ForeignKey("units.id"), nullable=False)
    factor = Column(Float, default=1.0)
    is_base = Column(Boolean, default=False)
    is_purchase_uom = Column(Boolean, default=False)
    selling_price = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", backref="product_uoms")
    uom = relationship("Unit")


class ProductVariant(Base):
    __tablename__ = "product_variants"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    sku = Column(String(50), unique=True, nullable=False, index=True)
    barcode = Column(String(100), nullable=True)
    name = Column(String(255), nullable=False)
    attribute1_name = Column(String(50), nullable=True)
    attribute1_value = Column(String(100), nullable=True)
    attribute2_name = Column(String(50), nullable=True)
    attribute2_value = Column(String(100), nullable=True)
    attribute3_name = Column(String(50), nullable=True)
    attribute3_value = Column(String(100), nullable=True)
    purchase_price = Column(Float, default=0.0)
    selling_price = Column(Float, default=0.0)
    member_price = Column(Float, default=0.0)
    wholesale_price = Column(Float, default=0.0)
    quantity = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    image = Column(String(500), nullable=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", back_populates="variants")
