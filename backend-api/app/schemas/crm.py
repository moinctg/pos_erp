from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class CampaignCreate(BaseModel):
    name: str
    type: str = "sms"
    subject: Optional[str] = None
    message: str
    target_audience: str = "all"
    scheduled_at: Optional[str] = None


class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    message: Optional[str] = None
    subject: Optional[str] = None
    status: Optional[str] = None
    scheduled_at: Optional[str] = None


class CampaignResponse(BaseModel):
    id: UUID
    name: str
    type: str
    subject: Optional[str]
    message: str
    target_audience: str
    status: str
    scheduled_at: Optional[datetime]
    sent_at: Optional[datetime]
    created_by: Optional[UUID]
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationCreate(BaseModel):
    recipient: str
    type: str = "sms"
    subject: Optional[str] = None
    message: str


class NotificationResponse(BaseModel):
    id: UUID
    recipient: str
    type: str
    subject: Optional[str]
    message: str
    status: str
    is_read: bool
    error_message: Optional[str] = None
    sent_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class MemberSegmentResponse(BaseModel):
    total_members: int
    active: int
    pending: int
    suspended: int
    new_this_month: int
    birthday_this_month: int
    high_value: int
    inactive_30d: int
