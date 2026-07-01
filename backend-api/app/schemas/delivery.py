from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from uuid import UUID


class DeliveryAssignRequest(BaseModel):
    order_id: str
    delivery_boy_id: str
    estimated_delivery_time: Optional[str] = None


class DeliveryStatusUpdate(BaseModel):
    order_id: str
    status: str
    notes: Optional[str] = None


class DeliveryChargeRequest(BaseModel):
    distance_km: float
    order_amount: float
    area: Optional[str] = None


class DeliveryChargeResponse(BaseModel):
    base_charge: float
    distance_charge: float
    total_charge: float


class DeliveryOrderResponse(BaseModel):
    id: UUID
    order_number: str
    customer_name: Optional[str]
    customer_phone: Optional[str]
    customer_address: Optional[str]
    total_amount: float
    delivery_charge: float
    status: str
    payment_method: str
    delivery_boy_id: Optional[UUID]
    delivery_boy_name: Optional[str]
    assigned_at: Optional[datetime]
    delivered_at: Optional[datetime]
    created_at: datetime
    items: list[dict]


class DeliveryBoyResponse(BaseModel):
    id: UUID
    full_name: str
    phone: Optional[str]
    active_deliveries: int = 0
    total_deliveries: int = 0
    is_available: bool = True
