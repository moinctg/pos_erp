import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class DocumentType(str, enum.Enum):
    NID = "nid"
    PASSPORT = "passport"
    BIRTH_CERTIFICATE = "birth_certificate"
    PROFILE_PHOTO = "profile_photo"
    TRADE_LICENSE = "trade_license"
    OTHER = "other"


class DocumentStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id"), nullable=False)
    document_type = Column(SAEnum(DocumentType, values_callable=lambda x: [e.value for e in x]), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_name = Column(String(255), nullable=True)
    mime_type = Column(String(100), nullable=True)
    status = Column(SAEnum(DocumentStatus, values_callable=lambda x: [e.value for e in x]), default=DocumentStatus.PENDING)
    verified_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    rejection_reason = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
