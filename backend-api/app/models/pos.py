import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Float, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class SessionStatus(str, enum.Enum):
    OPEN = "open"
    CLOSED = "closed"
    CANCELLED = "cancelled"


class POSSession(Base):
    __tablename__ = "pos_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_number = Column(String(20), unique=True, nullable=False)
    cashier_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    status = Column(SAEnum(SessionStatus, values_callable=lambda x: [e.value for e in x]), default=SessionStatus.OPEN)
    opening_balance = Column(Float, default=0.0)
    closing_balance = Column(Float, nullable=True)
    total_sales = Column(Float, default=0.0)
    total_cash = Column(Float, default=0.0)
    total_mobile = Column(Float, default=0.0)
    total_card = Column(Float, default=0.0)
    total_credit = Column(Float, default=0.0)
    order_count = Column(Integer, default=0)
    opened_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    closed_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

    cashier = relationship("User", back_populates="pos_sessions")
    orders = relationship("Order", back_populates="pos_session")


class POSPayment(Base):
    __tablename__ = "pos_payments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("pos_sessions.id"), nullable=False)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    payment_method = Column(String(50), nullable=False)
    amount = Column(Float, nullable=False)
    transaction_id = Column(String(100), nullable=True)
    paid_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class POSInvoice(Base):
    __tablename__ = "pos_invoices"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_number = Column(String(20), unique=True, nullable=False)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=False)
    invoice_data = Column(Text, nullable=True)
    pdf_url = Column(String(500), nullable=True)
    generated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
