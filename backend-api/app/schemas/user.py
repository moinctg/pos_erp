from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from uuid import UUID


class LoginRequest(BaseModel):
    username: str
    password: str


class MFALoginRequest(BaseModel):
    username: str
    password: str
    totp_code: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class MFARequiredResponse(BaseModel):
    mfa_required: bool = True
    message: str = "TOTP code required"


class UserCreate(BaseModel):
    email: str
    username: str
    password: str
    full_name: str
    phone: Optional[str] = None
    role: str = "cashier"


class UserUpdate(BaseModel):
    email: Optional[str] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    id: UUID
    email: str
    username: str
    full_name: str
    phone: Optional[str]
    role: str
    is_active: bool
    is_mfa_enabled: bool
    last_login: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class MFASetupResponse(BaseModel):
    secret: str
    qr_code_url: str
    manual_entry_key: str


class MFAVerifyRequest(BaseModel):
    totp_code: str


class MFAStatusResponse(BaseModel):
    is_mfa_enabled: bool
