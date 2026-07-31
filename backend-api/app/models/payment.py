import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class PaymentGateway(str, enum.Enum):
    SSL_COMMERZ = "ssl_commerz"
    BKASH = "bkash"
    NAGAD = "nagad"
    ROCKET = "rocket"
    BANGLA_QR = "bangla_qr"


class TransactionStatus(str, enum.Enum):
    INITIATED = "initiated"
    SUCCESS = "success"
    FAILED = "failed"
    CANCELLED = "cancelled"
    PENDING = "pending"


class PaymentTransaction(Base):
    __tablename__ = "payment_transactions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=True)
    gateway = Column(SAEnum(PaymentGateway, values_callable=lambda x: [e.value for e in x]), nullable=False)
    transaction_id = Column(String(100), unique=True, nullable=True)
    gateway_transaction_id = Column(String(200), nullable=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="BDT")
    status = Column(SAEnum(TransactionStatus, values_callable=lambda x: [e.value for e in x]), default=TransactionStatus.INITIATED)
    gateway_response = Column(Text, nullable=True)
    ipn_response = Column(Text, nullable=True)
    card_type = Column(String(50), nullable=True)
    card_number = Column(String(20), nullable=True)
    bank_tran_id = Column(String(100), nullable=True)
    risk_level = Column(Integer, nullable=True)
    error_message = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
