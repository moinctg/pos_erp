import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Integer, Text, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import ForeignKey
import enum

from app.core.database import Base


class TriggerEvent(str, enum.Enum):
    MEMBER_REGISTERED = "member_registered"
    MEMBER_APPROVED = "member_approved"
    ORDER_PLACED = "order_placed"
    ORDER_DELIVERED = "order_delivered"
    BIRTHDAY = "birthday"
    INACTIVE_30D = "inactive_30d"
    INACTIVE_60D = "inactive_60d"
    RENEWAL_DUE = "renewal_due"
    CONTRIBUTION_MADE = "contribution_made"
    LOYALTY_TIER_UP = "loyalty_tier_up"


class DripCampaign(Base):
    __tablename__ = "drip_campaigns"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    trigger_event = Column(SAEnum(TriggerEvent, values_callable=lambda x: [e.value for e in x]), nullable=False)
    delay_hours = Column(Integer, default=0)
    notification_type = Column(String(20), default="sms")
    subject = Column(String(255), nullable=True)
    message_template = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
