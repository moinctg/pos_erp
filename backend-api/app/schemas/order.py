from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class OrderItemCreate(BaseModel):
    product_id: str
    quantity: float
    unit_price: float
    discount_percent: float = 0.0
    is_member_price: bool = False


class OrderCreate(BaseModel):
    order_type: str = "pos"
    member_id: Optional[str] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    payment_method: str = "cash"
    cash_received: Optional[float] = None
    items: list[OrderItemCreate]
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
    customer_name: Optional[str]
    customer_phone: Optional[str]
    subtotal: float
    discount_amount: float
    tax_amount: float
    delivery_charge: float
    total_amount: float
    cashback_earned: float
    loyalty_points_earned: int
    payment_method: str
    payment_status: str
    paid_amount: float
    change_amount: float
    created_at: datetime
    items: list[OrderItemResponse] = []

    model_config = {"from_attributes": True}


class OrderListResponse(BaseModel):
    items: list[OrderResponse]
    total: int
    page: int
    size: int
