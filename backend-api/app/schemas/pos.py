from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID


class POSSessionCreate(BaseModel):
    opening_balance: float = 0.0


class POSSessionClose(BaseModel):
    closing_balance: float
    notes: Optional[str] = None


class POSSessionResponse(BaseModel):
    id: UUID
    session_number: str
    cashier_id: UUID
    status: str
    opening_balance: float
    closing_balance: Optional[float]
    total_sales: float
    total_cash: float
    total_mobile: float
    total_card: float
    total_credit: float
    order_count: int
    opened_at: datetime
    closed_at: Optional[datetime]

    model_config = {"from_attributes": True}
