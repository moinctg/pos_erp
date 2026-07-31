import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Boolean, Enum as SAEnum, ForeignKey, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum

from app.core.database import Base


class PromotionType(str, enum.Enum):
    PERCENTAGE_DISCOUNT = "percentage_discount"
    FIXED_DISCOUNT = "fixed_discount"
    BOGO = "bogo"
    BUNDLE = "bundle"


class PromotionApplyTo(str, enum.Enum):
    ALL_PRODUCTS = "all_products"
    SPECIFIC_PRODUCTS = "specific_products"
    SPECIFIC_CATEGORIES = "specific_categories"
    SPECIFIC_BRANDS = "specific_brands"


class Promotion(Base):
    __tablename__ = "promotions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    promotion_type = Column(SAEnum(PromotionType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    discount_value = Column(Float, nullable=False)
    max_discount_amount = Column(Float, nullable=True)
    min_purchase_amount = Column(Float, default=0)
    apply_to = Column(SAEnum(PromotionApplyTo, values_callable=lambda x: [e.value for e in x]), default=PromotionApplyTo.ALL_PRODUCTS)
    valid_from = Column(DateTime(timezone=True), nullable=False)
    valid_to = Column(DateTime(timezone=True), nullable=False)
    usage_limit = Column(Integer, default=0)
    used_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    bogo_buy_quantity = Column(Integer, nullable=True)
    bogo_free_quantity = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    products = relationship("PromotionProduct", back_populates="promotion", cascade="all, delete-orphan")
    categories = relationship("PromotionCategory", back_populates="promotion", cascade="all, delete-orphan")


class PromotionProduct(Base):
    __tablename__ = "promotion_products"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    promotion_id = Column(UUID(as_uuid=True), ForeignKey("promotions.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False)

    promotion = relationship("Promotion", back_populates="products")


class PromotionCategory(Base):
    __tablename__ = "promotion_categories"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    promotion_id = Column(UUID(as_uuid=True), ForeignKey("promotions.id", ondelete="CASCADE"), nullable=False)
    category_id = Column(UUID(as_uuid=True), ForeignKey("categories.id", ondelete="CASCADE"), nullable=False)

    promotion = relationship("Promotion", back_populates="categories")


class TieredPricing(Base):
    __tablename__ = "tiered_pricing"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    min_quantity = Column(Float, nullable=False)
    max_quantity = Column(Float, nullable=True)
    unit_price = Column(Float, nullable=True)
    discount_percent = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
