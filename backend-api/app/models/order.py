import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Date, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base
from app.models.customer import Customer


class OrderType(str, enum.Enum):
    POS = "pos"
    ONLINE = "online"
    DELIVERY = "delivery"


class OrderStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    PACKING = "packing"
    DELIVERING = "delivering"
    DELIVERED = "delivered"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    HOLD = "hold"


class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    MOBILE_BANKING = "mobile_banking"
    CARD = "card"
    MEMBER_CREDIT = "member_credit"


class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    PAID = "paid"
    PARTIALLY_PAID = "partially_paid"
    REFUNDED = "refunded"


class Order(Base):
    __tablename__ = "orders"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_number = Column(String(20), unique=True, nullable=False, index=True)
    order_type = Column(SAEnum(OrderType, values_callable=lambda x: [e.value for e in x]), default=OrderType.POS)
    status = Column(SAEnum(OrderStatus, values_callable=lambda x: [e.value for e in x]), default=OrderStatus.PENDING)

    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"), nullable=True)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=True)
    customer_id = Column(UUID(as_uuid=True), ForeignKey("customers.id"), nullable=True)
    customer_name = Column(String(255), nullable=True)
    customer_phone = Column(String(20), nullable=True)
    customer_email = Column(String(255), nullable=True)
    customer_address = Column(Text, nullable=True)
    customer_birthday = Column(Date, nullable=True)
    customer_gender = Column(String(10), nullable=True)
    customer_notes = Column(Text, nullable=True)

    subtotal = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    delivery_charge = Column(Float, default=0.0)
    total_amount = Column(Float, default=0.0)
    cashback_earned = Column(Float, default=0.0)
    loyalty_points_earned = Column(Integer, default=0)

    payment_method = Column(SAEnum(PaymentMethod, values_callable=lambda x: [e.value for e in x]), default=PaymentMethod.CASH)
    payment_status = Column(SAEnum(PaymentStatus, values_callable=lambda x: [e.value for e in x]), default=PaymentStatus.PENDING)
    paid_amount = Column(Float, default=0.0)
    change_amount = Column(Float, default=0.0)

    pos_session_id = Column(UUID(as_uuid=True), ForeignKey("pos_sessions.id"), nullable=True)
    coupon_id = Column(UUID(as_uuid=True), ForeignKey("coupons.id"), nullable=True)
    coupon_code = Column(String(50), nullable=True)
    coupon_discount = Column(Float, default=0.0)
    promotion_id = Column(UUID(as_uuid=True), ForeignKey("promotions.id"), nullable=True)
    promotion_discount = Column(Float, default=0.0)

    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    delivery_boy_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)

    delivery_zone_id = Column(UUID(as_uuid=True), ForeignKey("delivery_zones.id"), nullable=True)
    recipient_name = Column(String(255), nullable=True)
    delivery_notes = Column(Text, nullable=True)
    pod_data = Column(Text, nullable=True)

    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime(timezone=True), nullable=True)

    member = relationship("Member", back_populates="orders")
    customer = relationship("Customer", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    pos_session = relationship("POSSession", back_populates="orders")
    created_by_user = relationship("User", back_populates="orders", foreign_keys=[created_by])


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    product_name = Column(String(255), nullable=False)
    sku = Column(String(50), nullable=False)
    barcode = Column(String(100), nullable=True)
    quantity = Column(Float, nullable=False)
    unit_price = Column(Float, nullable=False)
    member_price = Column(Float, nullable=True)
    discount_percent = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    total_price = Column(Float, nullable=False)
    is_member_price = Column(Boolean, default=False)

    order = relationship("Order", back_populates="items")
