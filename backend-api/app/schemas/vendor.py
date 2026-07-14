from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class VendorCreate(BaseModel):
    company_name: str
    contact_person: Optional[str] = None
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    division: Optional[str] = None
    trade_license: Optional[str] = None
    tin_number: Optional[str] = None
    payment_terms: Optional[str] = None


class VendorUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    division: Optional[str] = None
    trade_license: Optional[str] = None
    tin_number: Optional[str] = None
    payment_terms: Optional[str] = None


class VendorResponse(BaseModel):
    id: UUID
    vendor_code: str
    company_name: str
    contact_person: Optional[str]
    phone: str
    email: Optional[str]
    address: Optional[str]
    city: Optional[str]
    division: Optional[str]
    trade_license: Optional[str]
    tin_number: Optional[str]
    payment_terms: Optional[str]
    due_balance: float
    total_purchases: float
    delivery_rating: float
    quality_rating: float
    price_rating: float
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class VendorListResponse(BaseModel):
    items: list[VendorResponse]
    total: int
    page: int
    size: int
