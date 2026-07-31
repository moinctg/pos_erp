from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from uuid import UUID


class WarehouseCreate(BaseModel):
    name: str
    code: str
    location: Optional[str] = None


class WarehouseUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    is_active: Optional[bool] = None


class WarehouseResponse(BaseModel):
    id: UUID
    name: str
    code: str
    location: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class InventoryItemResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    product_sku: str
    product_barcode: Optional[str]
    warehouse_id: UUID
    warehouse_name: str
    quantity: float
    reserved_quantity: float
    available_quantity: float
    reorder_level: float
    reorder_quantity: float
    updated_at: datetime

    model_config = {"from_attributes": True}


class StockInRequest(BaseModel):
    product_id: str
    warehouse_id: str
    quantity: float
    batch_number: Optional[str] = None
    purchase_price: Optional[float] = None
    expiry_date: Optional[date] = None
    notes: Optional[str] = None


class StockOutRequest(BaseModel):
    product_id: str
    warehouse_id: str
    quantity: float
    reason: str = "sale"
    reference_id: Optional[str] = None
    notes: Optional[str] = None


class StockTransferRequest(BaseModel):
    product_id: str
    from_warehouse_id: str
    to_warehouse_id: str
    quantity: float
    notes: Optional[str] = None


class StockAdjustmentRequest(BaseModel):
    product_id: str
    warehouse_id: str
    new_quantity: float
    reason: str
    notes: Optional[str] = None


class StockMovementResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: Optional[str]
    warehouse_id: UUID
    warehouse_name: Optional[str]
    movement_type: str
    quantity: float
    reference_type: Optional[str]
    reference_id: Optional[str]
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class BatchCreate(BaseModel):
    product_id: str
    batch_number: str
    quantity: float
    purchase_price: float = 0.0
    manufacturing_date: Optional[date] = None
    expiry_date: Optional[date] = None


class BatchUpdate(BaseModel):
    quantity: Optional[float] = None
    purchase_price: Optional[float] = None
    is_active: Optional[bool] = None


class BatchResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: Optional[str]
    batch_number: str
    quantity: float
    purchase_price: float
    manufacturing_date: Optional[date]
    expiry_date: Optional[date]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ReorderLevelUpdate(BaseModel):
    product_id: str
    warehouse_id: str
    reorder_level: float
    reorder_quantity: float = 0.0


class SerialNumberCreate(BaseModel):
    product_id: str
    serial_number: str
    batch_id: Optional[str] = None
    warehouse_id: Optional[str] = None
    location_bin: Optional[str] = None
    notes: Optional[str] = None


class SerialNumberBulkCreate(BaseModel):
    product_id: str
    serial_numbers: list[str]
    batch_id: Optional[str] = None
    warehouse_id: Optional[str] = None


class SerialNumberResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: Optional[str] = None
    product_sku: Optional[str] = None
    serial_number: str
    batch_id: Optional[UUID] = None
    batch_number: Optional[str] = None
    warehouse_id: Optional[UUID] = None
    warehouse_name: Optional[str] = None
    status: str
    order_id: Optional[UUID] = None
    location_bin: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    sold_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class CycleCountCreate(BaseModel):
    warehouse_id: str
    zone: Optional[str] = None
    scheduled_date: Optional[date] = None
    notes: Optional[str] = None
    product_ids: Optional[list[str]] = None


class CycleCountUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None


class CycleCountItemUpdate(BaseModel):
    counted_quantity: float
    notes: Optional[str] = None


class CycleCountItemResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: Optional[str] = None
    product_sku: Optional[str] = None
    expected_quantity: float
    counted_quantity: Optional[float]
    variance: float
    notes: Optional[str]
    counted_at: Optional[datetime]

    model_config = {"from_attributes": True}


class CycleCountResponse(BaseModel):
    id: UUID
    count_number: str
    warehouse_id: UUID
    warehouse_name: Optional[str] = None
    zone: Optional[str]
    status: str
    scheduled_date: Optional[date]
    counted_by: Optional[UUID]
    notes: Optional[str]
    total_items: int
    counted_items: int
    total_variance: float
    created_at: datetime
    completed_at: Optional[datetime]
    items: Optional[list[CycleCountItemResponse]] = None

    model_config = {"from_attributes": True}
