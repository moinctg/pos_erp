import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Boolean, Integer, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class StoreBanner(Base):
    """Admin-managed hero / hot-sale / dynamic commerce banner slides for the member storefront."""

    __tablename__ = "store_banners"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    section = Column(String(50), nullable=False, default="hero")  # hero | hot_sale | info
    title = Column(String(255), nullable=False)
    subtitle = Column(String(500), nullable=True)
    cta_text = Column(String(100), nullable=True)
    link = Column(String(500), nullable=True)
    bg = Column(String(100), nullable=True)
    accent = Column(String(100), nullable=True)
    emoji = Column(String(10), nullable=True)
    decor_emojis = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class FlashSaleConfig(Base):
    """Global flash sale config (ends_at drives the storefront countdown)."""

    __tablename__ = "flash_sale_config"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ends_at = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    items = relationship("FlashSaleItem", back_populates="config", cascade="all, delete-orphan")


class FlashSaleItem(Base):
    """A product discounted inside the current flash sale."""

    __tablename__ = "flash_sale_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    config_id = Column(UUID(as_uuid=True), ForeignKey("flash_sale_config.id", ondelete="CASCADE"), nullable=True)
    product_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    flash_price = Column(Float, nullable=True)
    stock = Column(Float, default=0)
    total_stock = Column(Float, default=0)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    config = relationship("FlashSaleConfig", back_populates="items")
