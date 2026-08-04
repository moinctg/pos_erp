from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, date
from uuid import UUID
import enum


class OrderType(str, enum.Enum):
    POS = "pos"
    ONLINE = "online"
    WHOLESALE = "wholesale"


class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    BKASH = "bkash"
    NAGAD = "nagad"
    ROCKET = "rocket"
    CARD = "card"
    BANK = "bank"
    MOBILE_BANKING = "mobile_banking"
    MEMBER_CREDIT = "member_credit"
    SSLCOMMERZ = "sslcommerz"


class OrderItemCreate(BaseModel):
    product_id: str
    quantity: float = Field(default=1, gt=0)
    unit_price: float = Field(..., ge=0)
    discount_percent: float = Field(default=0.0, ge=0, le=100)
    is_member_price: bool = False


class OrderCreate(BaseModel):
    order_type: OrderType = OrderType.POS
    member_id: Optional[str] = None
    customer_name: Optional[str] = Field(default=None, max_length=200)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    customer_email: Optional[str] = Field(default=None, max_length=200)
    customer_address: Optional[str] = None
    customer_birthday: Optional[date] = None
    customer_gender: Optional[str] = Field(default=None, max_length=10)
    customer_notes: Optional[str] = None
    payment_method: PaymentMethod = PaymentMethod.CASH
    cash_received: Optional[float] = Field(default=None, ge=0)
    delivery_charge: float = Field(default=0.0, ge=0)
    discount_amount: float = Field(default=0.0, ge=0)
    tax_amount: float = Field(default=0.0, ge=0)
    coupon_code: Optional[str] = None
    items: list[OrderItemCreate] = Field(..., min_length=1)
    notes: Optional[str] = None


class OrderItemResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    sku: str
    barcode: Optional[str]
    quantity: float
    unit_price: float
    member_price: Optional[float]
    discount_percent: float
    discount_amount: float
    total_price: float
    is_member_price: bool

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: UUID
    order_number: str
    order_type: str
    status: str
    member_id: Optional[UUID]
    customer_id: Optional[UUID]
    customer_name: Optional[str]
    customer_phone: Optional[str]
    customer_email: Optional[str]
    customer_address: Optional[str]
    customer_birthday: Optional[date]
    customer_gender: Optional[str]
    customer_notes: Optional[str]
    subtotal: float
    discount_amount: float
    coupon_discount: float = 0.0
    promotion_discount: float = 0.0
    tax_amount: float
    delivery_charge: float
    total_amount: float
    cashback_earned: float
    loyalty_points_earned: int
    payment_method: str
    payment_status: str
    paid_amount: float
    change_amount: float
    notes: Optional[str]
    created_at: datetime
    items: list[OrderItemResponse] = []

    model_config = {"from_attributes": True}


class OrderListResponse(BaseModel):
    items: list[OrderResponse]
    total: int
    page: int
    size: int
