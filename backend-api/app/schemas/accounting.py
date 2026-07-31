from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime, date
from uuid import UUID


# ─── Account ───────────────────────────────────────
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


# ─── Journal Entry ─────────────────────────────────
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
    fiscal_year_id: Optional[str] = None
    period_id: Optional[str] = None
    lines: list[JournalLineCreate]


class JournalEntryUpdate(BaseModel):
    description: Optional[str] = None
    lines: Optional[list[JournalLineCreate]] = None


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
    fiscal_year_id: Optional[UUID]
    period_id: Optional[UUID]
    is_reversed: bool = False
    reversal_entry_id: Optional[UUID]
    created_by: Optional[UUID]
    created_at: datetime
    lines: list[JournalLineResponse] = []

    model_config = {"from_attributes": True}


# ─── Trial Balance ─────────────────────────────────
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


# ─── Ledger ────────────────────────────────────────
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


# ─── P&L ───────────────────────────────────────────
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


# ─── Balance Sheet ─────────────────────────────────
class BalanceSheetResponse(BaseModel):
    date: str
    asset_items: list[ProfitLossItem]
    total_assets: float
    liability_items: list[ProfitLossItem]
    total_liabilities: float
    equity_items: list[ProfitLossItem]
    total_equity: float
    net_worth: float


# ─── Cash Book ─────────────────────────────────────
class CashBookResponse(BaseModel):
    entries: list[LedgerEntry]
    opening_balance: float
    total_receipts: float
    total_payments: float
    closing_balance: float


# ─── Cash Flow ─────────────────────────────────────
class CashFlowItem(BaseModel):
    category: str
    amount: float
    items: list[dict] = []


class CashFlowResponse(BaseModel):
    period_from: str
    period_to: str
    operating: CashFlowItem
    investing: CashFlowItem
    financing: CashFlowItem
    net_cash_flow: float
    opening_balance: float
    closing_balance: float


# ─── Fiscal Year ───────────────────────────────────
class FiscalYearCreate(BaseModel):
    name: str
    code: str
    start_date: str
    end_date: str


class FiscalYearUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None


class FiscalYearResponse(BaseModel):
    id: UUID
    name: str
    code: str
    start_date: date
    end_date: date
    is_closed: bool
    closed_at: Optional[datetime]
    closed_by: Optional[UUID]
    created_at: datetime
    periods: list['AccountingPeriodResponse'] = []

    model_config = {"from_attributes": True}


class AccountingPeriodResponse(BaseModel):
    id: UUID
    fiscal_year_id: UUID
    name: str
    start_date: date
    end_date: date
    is_closed: bool
    closed_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


FiscalYearResponse.model_rebuild()


class TaxRateCreate(BaseModel):
    name: str
    code: str
    rate: float
    type: str = "sales"
    description: Optional[str] = None
    is_active: Optional[bool] = True


class TaxRateUpdate(BaseModel):
    name: Optional[str] = None
    rate: Optional[float] = None
    type: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class TaxRateResponse(BaseModel):
    id: UUID
    name: str
    code: str
    rate: float
    type: str
    description: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Aging Reports ─────────────────────────────────
class AgingItem(BaseModel):
    id: str
    name: str
    code: Optional[str] = None
    phone: Optional[str] = None
    outstanding: float
    last_transaction_date: Optional[str] = None
    days_overdue: int = 0
    bucket: str = ""
    extra: Optional[Any] = None


class AgingResponse(BaseModel):
    total_outstanding: float
    aging_summary: dict
    at_risk_count: int = 0
    overdue_count: int = 0
    items: list[AgingItem]


# ─── Financial Ratios ──────────────────────────────
class FinancialRatiosResponse(BaseModel):
    liquidity: dict
    solvency: dict
    profitability: dict
    summary: dict
