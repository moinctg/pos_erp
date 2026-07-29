from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from uuid import UUID


class MemberFamilyCreate(BaseModel):
    name: str
    relation: str
    age: Optional[int] = None
    occupation: Optional[str] = None
    phone: Optional[str] = None


class MemberFamilyResponse(BaseModel):
    id: UUID
    name: str
    relation: str
    age: Optional[int]
    occupation: Optional[str]
    phone: Optional[str]

    model_config = {"from_attributes": True}


class MemberContributionCreate(BaseModel):
    amount: float
    payment_method: str
    transaction_id: Optional[str] = None
    month: int
    year: int
    notes: Optional[str] = None


class MemberContributionResponse(BaseModel):
    id: UUID
    amount: float
    payment_method: str
    transaction_id: Optional[str]
    month: int
    year: int
    paid_at: datetime

    model_config = {"from_attributes": True}


class MemberCardResponse(BaseModel):
    id: UUID
    card_number: str
    qr_code_data: Optional[str]
    qr_code_image: Optional[str]
    is_active: bool

    model_config = {"from_attributes": True}


class MemberCreate(BaseModel):
    full_name: str
    phone: str
    email: Optional[str] = None
    nid_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    occupation: Optional[str] = None
    present_address: Optional[str] = None
    permanent_address: Optional[str] = None
    division: Optional[str] = None
    district: Optional[str] = None
    upazila: Optional[str] = None
    credit_limit: Optional[float] = 0.0
    monthly_contribution: Optional[float] = 0.0


class MemberUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    present_address: Optional[str] = None
    permanent_address: Optional[str] = None
    occupation: Optional[str] = None
    credit_limit: Optional[float] = None
    monthly_contribution: Optional[float] = None


class MemberResponse(BaseModel):
    id: UUID
    member_id: str
    membership_number: str
    full_name: str
    phone: str
    email: Optional[str]
    nid_number: Optional[str]
    date_of_birth: Optional[date]
    gender: Optional[str]
    occupation: Optional[str]
    present_address: Optional[str]
    permanent_address: Optional[str]
    division: Optional[str]
    district: Optional[str]
    upazila: Optional[str]
    status: str
    credit_limit: float
    monthly_contribution: float
    total_contribution: float
    loyalty_points: int
    total_purchases: float
    purchase_count: int
    join_date: datetime
    created_at: datetime
    family_members: list[MemberFamilyResponse] = []
    member_card: Optional[MemberCardResponse] = None

    model_config = {"from_attributes": True}


class PurchasePeriodStats(BaseModel):
    total_count: int = 0
    total_amount: float = 0.0


class CardOrderSummary(BaseModel):
    id: str
    order_number: str
    total_amount: float
    created_at: datetime
    status: str


class MemberCardData(BaseModel):
    id: UUID
    member_id: str
    membership_number: str
    full_name: str
    phone: str
    email: Optional[str]
    date_of_birth: Optional[date]
    gender: Optional[str]
    blood_group: Optional[str]
    present_address: Optional[str]
    division: Optional[str]
    district: Optional[str]
    profile_image: Optional[str]
    status: str
    credit_limit: float
    credit_balance: float
    loyalty_points: int
    total_purchases: float
    purchase_count: int
    join_date: datetime
    member_card: Optional[MemberCardResponse] = None

    lifetime: PurchasePeriodStats = PurchasePeriodStats()
    this_week: PurchasePeriodStats = PurchasePeriodStats()
    this_month: PurchasePeriodStats = PurchasePeriodStats()
    this_year: PurchasePeriodStats = PurchasePeriodStats()
    recent_orders: list[CardOrderSummary] = []

    model_config = {"from_attributes": True}


class MemberPublicProfile(BaseModel):
    id: UUID
    member_id: str
    membership_number: str
    full_name: str
    phone: str
    email: Optional[str]
    profile_image: Optional[str]
    status: str
    total_purchases: float
    purchase_count: int
    lifetime: PurchasePeriodStats = PurchasePeriodStats()
    this_week: PurchasePeriodStats = PurchasePeriodStats()
    this_month: PurchasePeriodStats = PurchasePeriodStats()
    this_year: PurchasePeriodStats = PurchasePeriodStats()
    recent_orders: list[CardOrderSummary] = []

    model_config = {"from_attributes": True}


class MemberListResponse(BaseModel):
    items: list[MemberResponse]
    total: int
    page: int
    size: int
