import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Enum as SAEnum, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
import enum

from app.core.database import Base


class ObligationStatus(str, enum.Enum):
    MET = "met"
    MISSED = "missed"
    WAIVED = "waived"
    PENDING = "pending"


class MonthlyObligation(Base):
    __tablename__ = "monthly_obligations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    year = Column(Integer, nullable=False)
    month = Column(Integer, nullable=False)
    min_purchase_amount = Column(Float, default=100.0)
    actual_purchase_amount = Column(Float, default=0.0)
    status = Column(SAEnum(ObligationStatus, values_callable=lambda x: [e.value for e in x]), default=ObligationStatus.PENDING)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=True)
    notes = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
