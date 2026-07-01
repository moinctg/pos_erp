from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class DocumentResponse(BaseModel):
    id: UUID
    member_id: UUID
    document_type: str
    file_url: str
    file_name: Optional[str]
    mime_type: Optional[str]
    status: str
    verified_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class MemberRegistrationRequest(BaseModel):
    full_name: str
    phone: str
    email: Optional[str] = None
    nid_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    occupation: Optional[str] = None
    present_address: Optional[str] = None
    permanent_address: Optional[str] = None
    division: Optional[str] = None
    district: Optional[str] = None
    upazila: Optional[str] = None
    monthly_contribution: Optional[float] = 0.0


class KYCVerificationRequest(BaseModel):
    document_id: str
    status: str  # verified / rejected
    rejection_reason: Optional[str] = None
