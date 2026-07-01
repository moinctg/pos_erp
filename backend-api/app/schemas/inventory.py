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
