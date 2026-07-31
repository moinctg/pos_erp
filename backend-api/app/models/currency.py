import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Enum as SAEnum, Boolean
from sqlalchemy.dialects.postgresql import UUID
import enum

from app.core.database import Base


class CurrencyCode(str, enum.Enum):
    BDT = "BDT"
    USD = "USD"
    EUR = "EUR"
    GBP = "GBP"
    INR = "INR"
    JPY = "JPY"
    CNY = "CNY"
    SAR = "SAR"
    AED = "AED"
    MYR = "MYR"


class FXRate(Base):
    __tablename__ = "fx_rates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    base_currency = Column(SAEnum(CurrencyCode, values_callable=lambda x: [e.value for e in x]), nullable=False)
    target_currency = Column(SAEnum(CurrencyCode, values_callable=lambda x: [e.value for e in x]), nullable=False)
    rate = Column(Float, nullable=False)
    source = Column(String(50), default="manual")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
