from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID


class VendorCreate(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=200)
    contact_person: Optional[str] = Field(default=None, max_length=200)
    phone: str = Field(..., min_length=5, max_length=20, pattern=r'^\+?[\d\s\-\(\)]+$')
    alt_phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=200)
    website: Optional[str] = Field(default=None, max_length=500)
    fax: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = None
    city: Optional[str] = Field(default=None, max_length=100)
    division: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default="Bangladesh", max_length=100)
    trade_license: Optional[str] = Field(default=None, max_length=100)
    tin_number: Optional[str] = Field(default=None, max_length=50)
    bin_number: Optional[str] = Field(default=None, max_length=50)
    vat_number: Optional[str] = Field(default=None, max_length=50)
    bank_name: Optional[str] = Field(default=None, max_length=200)
    bank_account_name: Optional[str] = Field(default=None, max_length=200)
    bank_account_number: Optional[str] = Field(default=None, max_length=50)
    bank_routing_number: Optional[str] = Field(default=None, max_length=20)
    payment_terms: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None


class VendorUpdate(BaseModel):
    company_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    contact_person: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, min_length=5, max_length=20, pattern=r'^\+?[\d\s\-\(\)]+$')
    alt_phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=200)
    website: Optional[str] = Field(default=None, max_length=500)
    fax: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = None
    city: Optional[str] = Field(default=None, max_length=100)
    division: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    trade_license: Optional[str] = Field(default=None, max_length=100)
    tin_number: Optional[str] = Field(default=None, max_length=50)
    bin_number: Optional[str] = Field(default=None, max_length=50)
    vat_number: Optional[str] = Field(default=None, max_length=50)
    bank_name: Optional[str] = Field(default=None, max_length=200)
    bank_account_name: Optional[str] = Field(default=None, max_length=200)
    bank_account_number: Optional[str] = Field(default=None, max_length=50)
    bank_routing_number: Optional[str] = Field(default=None, max_length=20)
    payment_terms: Optional[str] = Field(default=None, max_length=100)
    credit_limit: Optional[float] = Field(default=None, ge=0)
    lead_time_days: Optional[int] = Field(default=None, ge=0)
    min_order_amount: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class VendorResponse(BaseModel):
    id: UUID
    vendor_code: str
    company_name: str
    contact_person: Optional[str]
    phone: str
    alt_phone: Optional[str]
    email: Optional[str]
    website: Optional[str]
    fax: Optional[str]
    address: Optional[str]
    city: Optional[str]
    division: Optional[str]
    postal_code: Optional[str]
    country: Optional[str]
    trade_license: Optional[str]
    tin_number: Optional[str]
    bin_number: Optional[str]
    vat_number: Optional[str]
    bank_name: Optional[str]
    bank_account_name: Optional[str]
    bank_account_number: Optional[str]
    bank_routing_number: Optional[str]
    payment_terms: Optional[str]
    credit_limit: float
    due_balance: float
    total_purchases: float
    delivery_rating: float
    quality_rating: float
    price_rating: float
    communication_rating: float
    overall_rating: float
    lead_time_days: int
    min_order_amount: float
    notes: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class VendorListResponse(BaseModel):
    items: list[VendorResponse]
    total: int
    page: int
    size: int
