from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from uuid import UUID


class PurchaseOrderItemCreate(BaseModel):
    product_id: str
    quantity: float
    unit_price: float


class PurchaseOrderCreate(BaseModel):
    vendor_id: str
    warehouse_id: str
    expected_delivery_date: Optional[date] = None
    notes: Optional[str] = None
    items: list[PurchaseOrderItemCreate]


class PurchaseOrderUpdate(BaseModel):
    expected_delivery_date: Optional[date] = None
    notes: Optional[str] = None


class PurchaseOrderItemResponse(BaseModel):
    id: UUID
    product_id: UUID
    product_name: Optional[str]
    product_sku: Optional[str]
    quantity: float
    received_quantity: float
    unit_price: float
    total_price: float

    model_config = {"from_attributes": True}


class PurchaseOrderResponse(BaseModel):
    id: UUID
    po_number: str
    vendor_id: UUID
    vendor_name: Optional[str]
    warehouse_id: UUID
    warehouse_name: Optional[str]
    status: str
    order_date: date
    expected_delivery_date: Optional[date]
    subtotal: float
    discount_amount: float
    tax_amount: float
    total_amount: float
    notes: Optional[str]
    created_by: Optional[UUID]
    created_at: datetime
    items: list[PurchaseOrderItemResponse] = []

    model_config = {"from_attributes": True}


class PurchaseOrderListResponse(BaseModel):
    items: list[PurchaseOrderResponse]
    total: int
    page: int
    size: int


class PurchaseReceiptCreate(BaseModel):
    purchase_order_id: str
    notes: Optional[str] = None
    items: list[PurchaseOrderItemCreate]


class PurchaseReceiptResponse(BaseModel):
    id: UUID
    receipt_number: str
    purchase_order_id: UUID
    received_date: datetime
    notes: Optional[str]
    created_by: Optional[UUID]

    model_config = {"from_attributes": True}


class PODashboardResponse(BaseModel):
    total_pos: int
    pending_approval: int
    overdue_deliveries: int
    received_this_month: float
    pending_receipt_total: float


class VendorPerformanceResponse(BaseModel):
    vendor_id: UUID
    vendor_name: str
    total_orders: int
    total_spent: float
    avg_delivery_days: float
    quality_rating: float
    delivery_rating: float
    price_rating: float
    overall_score: float
