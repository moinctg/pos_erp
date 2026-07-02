import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Text, Float
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey

from app.core.database import Base


class Company(Base):
    __tablename__ = "companies"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    name_bn = Column(String(255), nullable=True)
    legal_name = Column(String(255), nullable=True)
    legal_name_bn = Column(String(255), nullable=True)
    address = Column(Text, nullable=True)
    address_bn = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)
    mobile = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    website = Column(String(255), nullable=True)
    currency = Column(String(3), default="BDT")
    parent_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    tax_id = Column(String(50), nullable=True)
    bin = Column(String(50), nullable=True)
    logo_url = Column(String(500), nullable=True)
    pos_printer = Column(String(100), nullable=True)
    pos_receipt_header = Column(Text, nullable=True)
    pos_receipt_footer = Column(Text, nullable=True)
    barcode_format = Column(String(20), default="CODE128")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    parent = relationship("Company", remote_side=[id], backref="subsidiaries")


class InterCompanyTransaction(Base):
    __tablename__ = "inter_company_transactions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    from_company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"), nullable=False)
    to_company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id"), nullable=False)
    journal_entry_id = Column(UUID(as_uuid=True), ForeignKey("journal_entries.id"), nullable=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(3), default="BDT")
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
