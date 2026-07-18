import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey

from app.core.database import Base


class Vendor(Base):
    __tablename__ = "vendors"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    vendor_code = Column(String(20), unique=True, nullable=False)
    company_name = Column(String(255), nullable=False)
    contact_person = Column(String(255), nullable=True)
    phone = Column(String(20), nullable=False)
    alt_phone = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    website = Column(String(255), nullable=True)
    fax = Column(String(50), nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    division = Column(String(100), nullable=True)
    postal_code = Column(String(20), nullable=True)
    country = Column(String(100), nullable=True, default="Bangladesh")
    trade_license = Column(String(100), nullable=True)
    tin_number = Column(String(100), nullable=True)
    bin_number = Column(String(100), nullable=True)
    vat_number = Column(String(100), nullable=True)
    bank_name = Column(String(255), nullable=True)
    bank_account_name = Column(String(255), nullable=True)
    bank_account_number = Column(String(100), nullable=True)
    bank_routing_number = Column(String(50), nullable=True)
    payment_terms = Column(String(255), nullable=True)
    credit_limit = Column(Float, default=0.0)
    due_balance = Column(Float, default=0.0)
    total_purchases = Column(Float, default=0.0)
    delivery_rating = Column(Float, default=0.0)
    quality_rating = Column(Float, default=0.0)
    price_rating = Column(Float, default=0.0)
    communication_rating = Column(Float, default=0.0)
    overall_rating = Column(Float, default=0.0)
    lead_time_days = Column(Integer, default=7)
    min_order_amount = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    vendor_products = relationship("VendorProduct", back_populates="vendor", cascade="all, delete-orphan")
    purchase_orders = relationship("PurchaseOrder", back_populates="vendor")


class VendorProduct(Base):
    __tablename__ = "vendor_products"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    vendor_id = Column(UUID(as_uuid=True), ForeignKey("vendors.id"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    supplier_sku = Column(String(100), nullable=True)
    price = Column(Float, nullable=False)
    lead_time_days = Column(Integer, nullable=True)
    is_preferred = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    vendor = relationship("Vendor", back_populates="vendor_products")
    product = relationship("Product", back_populates="vendor_products")
