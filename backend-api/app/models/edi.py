import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Enum as SAEnum, JSON
from sqlalchemy.dialects.postgresql import UUID
import enum

from app.core.database import Base


class EDIDocumentType(str, enum.Enum):
    PO_850 = "850"
    INVOICE_810 = "810"
    ASN_856 = "856"


class EDIDocumentStatus(str, enum.Enum):
    RECEIVED = "received"
    PARSED = "parsed"
    FAILED = "failed"
    PROCESSED = "processed"


class EDIDocument(Base):
    __tablename__ = "edi_documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_type = Column(SAEnum(EDIDocumentType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    raw_content = Column(Text, nullable=False)
    status = Column(SAEnum(EDIDocumentStatus, values_callable=lambda x: [e.value for e in x]), default=EDIDocumentStatus.RECEIVED)
    parsed_data = Column(JSON, nullable=True)
    error_message = Column(Text, nullable=True)
    sender_id = Column(String(100), nullable=True)
    receiver_id = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    processed_at = Column(DateTime(timezone=True), nullable=True)
