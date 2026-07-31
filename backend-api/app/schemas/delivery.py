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


class BatchAssignRequest(BaseModel):
    order_ids: list[str]
    delivery_boy_id: str


class DeliveryZoneCreate(BaseModel):
    name: str
    city: Optional[str] = None
    base_charge: float = 30.0
    per_km_rate: float = 10.0
    min_order_free_delivery: float = 1000.0
    is_active: bool = True


class DeliveryZoneUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    base_charge: Optional[float] = None
    per_km_rate: Optional[float] = None
    min_order_free_delivery: Optional[float] = None
    is_active: Optional[bool] = None


class DeliveryZoneResponse(BaseModel):
    id: UUID
    name: str
    city: Optional[str]
    base_charge: float
    per_km_rate: float
    min_order_free_delivery: float
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class DeliveryTrackingResponse(BaseModel):
    id: UUID
    order_id: UUID
    status: str
    notes: Optional[str]
    created_by: Optional[UUID]
    created_at: datetime

    model_config = {"from_attributes": True}
