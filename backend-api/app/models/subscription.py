import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Date, Float, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class SubscriptionFrequency(str, enum.Enum):
    DAILY = "daily"
    WEEKLY = "weekly"
    BIWEEKLY = "biweekly"
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"


class SubscriptionStatus(str, enum.Enum):
    ACTIVE = "active"
    PAUSED = "paused"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


class RecurringOrder(Base):
    __tablename__ = "recurring_orders"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id"), nullable=False)
    quantity = Column(Float, nullable=False)
    frequency = Column(SAEnum(SubscriptionFrequency, values_callable=lambda x: [e.value for e in x]), nullable=False)
    next_delivery_date = Column(Date, nullable=False)
    last_delivery_date = Column(Date, nullable=True)
    status = Column(SAEnum(SubscriptionStatus, values_callable=lambda x: [e.value for e in x]), default=SubscriptionStatus.ACTIVE)
    delivery_method = Column(String(20), default="pickup")
    delivery_address = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    auto_pay = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    cancelled_at = Column(DateTime(timezone=True), nullable=True)

    member = relationship("Member")
    product = relationship("Product")


class RecurringOrderHistory(Base):
    __tablename__ = "recurring_order_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recurring_order_id = Column(UUID(as_uuid=True), ForeignKey("recurring_orders.id"), nullable=False)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=True)
    delivery_date = Column(Date, nullable=False)
    quantity = Column(Float, nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String(20), default="pending")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
