from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from uuid import UUID


class AccountCreate(BaseModel):
    code: str
    name: str
    account_type: str
    parent_id: Optional[str] = None
    description: Optional[str] = None


class AccountUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class AccountResponse(BaseModel):
    id: UUID
    code: str
    name: str
    account_type: str
    parent_id: Optional[UUID]
    parent_name: Optional[str] = None
    description: Optional[str]
    is_active: bool
    balance: float
    children: list['AccountResponse'] = []

    model_config = {"from_attributes": True}


class JournalLineCreate(BaseModel):
    account_id: str
    debit: float = 0.0
    credit: float = 0.0
    description: Optional[str] = None


class JournalEntryCreate(BaseModel):
    entry_date: date
    description: str
    reference_type: Optional[str] = None
    reference_id: Optional[str] = None
    lines: list[JournalLineCreate]


class JournalLineResponse(BaseModel):
    id: UUID
    account_id: UUID
    account_code: Optional[str]
    account_name: Optional[str]
    debit: float
    credit: float
    description: Optional[str]

    model_config = {"from_attributes": True}


class JournalEntryResponse(BaseModel):
    id: UUID
    entry_number: str
    entry_date: date
    description: Optional[str]
    reference_type: Optional[str]
    reference_id: Optional[UUID]
    created_by: Optional[UUID]
    created_at: datetime
    lines: list[JournalLineResponse] = []

    model_config = {"from_attributes": True}


class TrialBalanceItem(BaseModel):
    account_id: UUID
    account_code: str
    account_name: str
    account_type: str
    debit: float
    credit: float
    balance: float


class TrialBalanceResponse(BaseModel):
    date: str
    items: list[TrialBalanceItem]
    total_debit: float
    total_credit: float


class LedgerEntry(BaseModel):
    date: date
    entry_number: str
    description: Optional[str]
    debit: float
    credit: float
    balance: float


class LedgerResponse(BaseModel):
    account_id: UUID
    account_code: str
    account_name: str
    entries: list[LedgerEntry]
    opening_balance: float
    closing_balance: float


class ProfitLossItem(BaseModel):
    account_id: UUID
    account_code: str
    account_name: str
    amount: float


class ProfitLossResponse(BaseModel):
    date_from: str
    date_to: str
    revenue_items: list[ProfitLossItem]
    total_revenue: float
    expense_items: list[ProfitLossItem]
    total_expenses: float
    gross_profit: float
    net_profit: float
    cogs: float = 0.0


class BalanceSheetResponse(BaseModel):
    date: str
    asset_items: list[ProfitLossItem]
    total_assets: float
    liability_items: list[ProfitLossItem]
    total_liabilities: float
    equity_items: list[ProfitLossItem]
    total_equity: float
    net_worth: float


class CashBookResponse(BaseModel):
    entries: list[LedgerEntry]
    opening_balance: float
    total_receipts: float
    total_payments: float
    closing_balance: float
