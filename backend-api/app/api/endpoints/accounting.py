from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from uuid import uuid4
from datetime import datetime, timezone, date, timedelta
import random, string

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.models.accounting import Account, AccountType, JournalEntry, JournalLine
from app.models.order import Order
from app.models.user import User
from app.schemas.accounting import (
    AccountCreate, AccountUpdate, AccountResponse,
    JournalEntryCreate, JournalEntryResponse, JournalLineResponse,
    TrialBalanceResponse, TrialBalanceItem,
    LedgerResponse, LedgerEntry,
    ProfitLossResponse, ProfitLossItem,
    BalanceSheetResponse,
    CashBookResponse,
)

router = APIRouter(prefix="/accounting", tags=["Accounting"])


def generate_entry_number() -> str:
    ts = datetime.now().strftime("%y%m%d%H%M%S")
    rand = "".join(random.choices(string.digits, k=4))
    return f"JE-{ts}-{rand}"


DEFAULT_ACCOUNTS = [
    {"code": "1000", "name": "Cash", "type": "asset"},
    {"code": "1100", "name": "Bank Account", "type": "asset"},
    {"code": "1200", "name": "Accounts Receivable", "type": "asset"},
    {"code": "1300", "name": "Inventory", "type": "asset"},
    {"code": "1400", "name": "Fixed Assets", "type": "asset"},
    {"code": "2000", "name": "Accounts Payable", "type": "liability"},
    {"code": "2100", "name": "Member Deposits", "type": "liability"},
    {"code": "2200", "name": "Due to Vendors", "type": "liability"},
    {"code": "3000", "name": "Owner's Equity", "type": "equity"},
    {"code": "3100", "name": "Retained Earnings", "type": "equity"},
    {"code": "4000", "name": "Sales Revenue", "type": "revenue"},
    {"code": "4100", "name": "Service Income", "type": "revenue"},
    {"code": "5000", "name": "Cost of Goods Sold", "type": "expense"},
    {"code": "5100", "name": "Salaries & Wages", "type": "expense"},
    {"code": "5200", "name": "Rent & Utilities", "type": "expense"},
    {"code": "5300", "name": "Office Expenses", "type": "expense"},
    {"code": "5400", "name": "Marketing", "type": "expense"},
]


@router.post("/seed", status_code=201)
async def seed_default_accounts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:write")),
):
    existing = await db.execute(select(func.count(Account.id)))
    if existing.scalar() > 0:
        return {"message": "Accounts already seeded", "count": existing.scalar()}

    for acc in DEFAULT_ACCOUNTS:
        account = Account(
            code=acc["code"],
            name=acc["name"],
            account_type=AccountType(acc["type"]),
        )
        db.add(account)
    await db.flush()
    return {"message": f"Seeded {len(DEFAULT_ACCOUNTS)} default accounts"}


@router.get("/accounts", response_model=list[AccountResponse])
async def list_accounts(
    account_type: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    query = select(Account).order_by(Account.code)
    if account_type:
        query = query.where(Account.account_type == account_type)

    result = await db.execute(query)
    accounts = result.scalars().all()

    account_map = {str(a.id): a for a in accounts}

    def build_tree(parent_id=None):
        items = []
        for a in accounts:
            if str(a.parent_id or '') == str(parent_id or ''):
                children = build_tree(a.id)
                items.append(AccountResponse(
                    id=a.id, code=a.code, name=a.name,
                    account_type=a.account_type.value,
                    parent_id=a.parent_id,
                    parent_name=account_map[str(a.parent_id)].name if a.parent_id and str(a.parent_id) in account_map else None,
                    description=a.description,
                    is_active=a.is_active, balance=a.balance,
                    children=children,
                ))
        return items

    return build_tree()


@router.post("/accounts", response_model=AccountResponse, status_code=201)
async def create_account(
    data: AccountCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:write")),
):
    existing = await db.execute(select(Account).where(Account.code == data.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Account code already exists")

    account = Account(
        code=data.code,
        name=data.name,
        account_type=AccountType(data.account_type),
        parent_id=data.parent_id,
        description=data.description,
    )
    db.add(account)
    await db.flush()
    await db.refresh(account)
    return AccountResponse(
        id=account.id, code=account.code, name=account.name,
        account_type=account.account_type.value,
        parent_id=account.parent_id, description=account.description,
        is_active=account.is_active, balance=account.balance,
    )


@router.put("/accounts/{account_id}", response_model=AccountResponse)
async def update_account(
    account_id: str,
    data: AccountUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:write")),
):
    result = await db.execute(select(Account).where(Account.id == account_id))
    account = result.scalar_one_or_none()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(account, key, val)

    await db.flush()
    await db.refresh(account)
    return AccountResponse(
        id=account.id, code=account.code, name=account.name,
        account_type=account.account_type.value,
        parent_id=account.parent_id, description=account.description,
        is_active=account.is_active, balance=account.balance,
    )


@router.post("/journal-entries", response_model=JournalEntryResponse, status_code=201)
async def create_journal_entry(
    data: JournalEntryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:write")),
):
    total_debit = sum(l.debit for l in data.lines)
    total_credit = sum(l.credit for l in data.lines)

    if abs(total_debit - total_credit) > 0.01:
        raise HTTPException(status_code=400, detail="Debit and credit totals must match")

    entry = JournalEntry(
        entry_number=generate_entry_number(),
        entry_date=data.entry_date,
        description=data.description,
        reference_type=data.reference_type,
        reference_id=data.reference_id,
        created_by=current_user.id,
    )
    db.add(entry)
    await db.flush()

    for line_data in data.lines:
        account = await db.execute(select(Account).where(Account.id == line_data.account_id))
        if not account.scalar_one_or_none():
            raise HTTPException(status_code=404, detail=f"Account {line_data.account_id} not found")

        line = JournalLine(
            entry_id=entry.id,
            account_id=line_data.account_id,
            debit=line_data.debit,
            credit=line_data.credit,
            description=line_data.description,
        )
        db.add(line)

        acc = account.scalar_one()
        account_type = acc.account_type
        if account_type in (AccountType.ASSET, AccountType.EXPENSE):
            acc.balance += line_data.debit - line_data.credit
        else:
            acc.balance += line_data.credit - line_data.debit

    await db.flush()
    await db.refresh(entry)

    return await get_journal_entry(str(entry.id), db, current_user)


@router.get("/journal-entries", response_model=list[JournalEntryResponse])
async def list_journal_entries(
    date_from: str = Query(None),
    date_to: str = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    query = text("""
        SELECT je.id, je.entry_number, je.entry_date, je.description,
               je.reference_type, je.reference_id, je.created_by, je.created_at
        FROM journal_entries je
        WHERE 1=1
    """)
    params = {}

    if date_from:
        query = text(str(query) + " AND je.entry_date >= :df")
        params["df"] = date_from
    if date_to:
        query = text(str(query) + " AND je.entry_date <= :dt")
        params["dt"] = date_to

    query = text(str(query) + " ORDER BY je.created_at DESC LIMIT :lim")
    params["lim"] = limit

    result = await db.execute(query, params)
    rows = result.fetchall()

    entries = []
    for row in rows:
        lines_result = await db.execute(
            text("""
                SELECT jl.id, jl.account_id, a.code, a.name, jl.debit, jl.credit, jl.description
                FROM journal_lines jl
                JOIN accounts a ON jl.account_id = a.id
                WHERE jl.entry_id = :eid
            """),
            {"eid": row[0]},
        )
        lines = [
            JournalLineResponse(
                id=r[0], account_id=r[1], account_code=r[2],
                account_name=r[3], debit=float(r[4]), credit=float(r[5]),
                description=r[6],
            )
            for r in lines_result.fetchall()
        ]

        entries.append(JournalEntryResponse(
            id=row[0], entry_number=row[1], entry_date=row[2],
            description=row[3], reference_type=row[4],
            reference_id=row[5], created_by=row[6], created_at=row[7],
            lines=lines,
        ))

    return entries


async def get_journal_entry(entry_id: str, db: AsyncSession, current_user: User):
    result = await db.execute(
        text("SELECT id, entry_number, entry_date, description, reference_type, reference_id, created_by, created_at FROM journal_entries WHERE id = :eid"),
        {"eid": entry_id},
    )
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Journal entry not found")

    lines_result = await db.execute(
        text("SELECT jl.id, jl.account_id, a.code, a.name, jl.debit, jl.credit, jl.description FROM journal_lines jl JOIN accounts a ON jl.account_id = a.id WHERE jl.entry_id = :eid"),
        {"eid": entry_id},
    )
    lines = [
        JournalLineResponse(
            id=r[0], account_id=r[1], account_code=r[2],
            account_name=r[3], debit=float(r[4]), credit=float(r[5]),
            description=r[6],
        )
        for r in lines_result.fetchall()
    ]

    return JournalEntryResponse(
        id=row[0], entry_number=row[1], entry_date=row[2],
        description=row[3], reference_type=row[4],
        reference_id=row[5], created_by=row[6], created_at=row[7],
        lines=lines,
    )


@router.get("/trial-balance", response_model=TrialBalanceResponse)
async def trial_balance(
    as_of_date: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    query = text("""
        SELECT a.id, a.code, a.name, a.account_type::text,
               COALESCE(SUM(jl.debit), 0) as total_debit,
               COALESCE(SUM(jl.credit), 0) as total_credit
        FROM accounts a
        LEFT JOIN journal_lines jl ON a.id = jl.account_id
        LEFT JOIN journal_entries je ON jl.entry_id = je.id
        WHERE 1=1
    """)
    params = {}

    if as_of_date:
        query = text(str(query) + " AND je.entry_date <= :asof")
        params["asof"] = as_of_date

    query = text(str(query) + " GROUP BY a.id, a.code, a.name, a.account_type ORDER BY a.code")

    result = await db.execute(query, params)
    rows = result.fetchall()

    items = []
    total_debit = 0.0
    total_credit = 0.0

    for r in rows:
        debit = float(r[4])
        credit = float(r[5])
        acc_type = r[3]

        if acc_type in ("asset", "expense"):
            balance = debit - credit
        else:
            balance = credit - debit

        item = TrialBalanceItem(
            account_id=r[0], account_code=r[1], account_name=r[2],
            account_type=acc_type,
            debit=round(debit, 2),
            credit=round(credit, 2),
            balance=round(balance, 2),
        )
        items.append(item)
        total_debit += debit
        total_credit += credit

    return TrialBalanceResponse(
        date=as_of_date or date.today().isoformat(),
        items=items,
        total_debit=round(total_debit, 2),
        total_credit=round(total_credit, 2),
    )


@router.get("/ledger/{account_id}", response_model=LedgerResponse)
async def account_ledger(
    account_id: str,
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    account = await db.execute(select(Account).where(Account.id == account_id))
    acc = account.scalar_one_or_none()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")

    query = text("""
        SELECT je.entry_date, je.entry_number, je.description,
               jl.debit, jl.credit
        FROM journal_lines jl
        JOIN journal_entries je ON jl.entry_id = je.id
        WHERE jl.account_id = :aid
    """)
    params = {"aid": account_id}

    if date_from:
        query = text(str(query) + " AND je.entry_date >= :df")
        params["df"] = date_from
    if date_to:
        query = text(str(query) + " AND je.entry_date <= :dt")
        params["dt"] = date_to

    query = text(str(query) + " ORDER BY je.entry_date ASC, je.created_at ASC")

    result = await db.execute(query, params)
    rows = result.fetchall()

    opening = 0.0
    balance = opening
    entries = []

    for r in rows:
        debit = float(r[3])
        credit = float(r[4])
        acc_type = acc.account_type

        if acc_type in (AccountType.ASSET, AccountType.EXPENSE):
            balance += debit - credit
        else:
            balance += credit - debit

        entries.append(LedgerEntry(
            date=r[0], entry_number=r[1], description=r[2],
            debit=debit, credit=credit, balance=round(balance, 2),
        ))

    return LedgerResponse(
        account_id=acc.id,
        account_code=acc.code,
        account_name=acc.name,
        entries=entries,
        opening_balance=round(opening, 2),
        closing_balance=round(balance, 2),
    )


@router.get("/profit-loss", response_model=ProfitLossResponse)
async def profit_loss(
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    if not date_to:
        date_to = date.today().isoformat()
    if not date_from:
        date_from = (date.today() - timedelta(days=30)).isoformat()

    revenue = await db.execute(
        text("""
            SELECT a.id, a.code, a.name, SUM(jl.credit - jl.debit) as amount
            FROM accounts a
            JOIN journal_lines jl ON a.id = jl.account_id
            JOIN journal_entries je ON jl.entry_id = je.id
            WHERE a.account_type = 'revenue'
              AND je.entry_date >= :df AND je.entry_date <= :dt
            GROUP BY a.id, a.code, a.name
            HAVING SUM(jl.credit - jl.debit) > 0
            ORDER BY a.code
        """),
        {"df": date_from, "dt": date_to},
    )
    revenue_items = [
        ProfitLossItem(account_id=r[0], account_code=r[1], account_name=r[2], amount=round(float(r[3]), 2))
        for r in revenue.fetchall()
    ]

    expenses = await db.execute(
        text("""
            SELECT a.id, a.code, a.name, SUM(jl.debit - jl.credit) as amount
            FROM accounts a
            JOIN journal_lines jl ON a.id = jl.account_id
            JOIN journal_entries je ON jl.entry_id = je.id
            WHERE a.account_type = 'expense'
              AND je.entry_date >= :df AND je.entry_date <= :dt
            GROUP BY a.id, a.code, a.name
            HAVING SUM(jl.debit - jl.credit) > 0
            ORDER BY a.code
        """),
        {"df": date_from, "dt": date_to},
    )
    expense_items = [
        ProfitLossItem(account_id=r[0], account_code=r[1], account_name=r[2], amount=round(float(r[3]), 2))
        for r in expenses.fetchall()
    ]

    result = await db.execute(
        text("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE created_at >= :df AND created_at <= :dt AND status != 'cancelled"),
        {"df": date_from, "dt": date_to},
    )
    order_total = float(result.scalar())

    total_revenue = sum(i.amount for i in revenue_items) or order_total

    cogs_result = await db.execute(
        text("""
            SELECT COALESCE(SUM(jl.debit - jl.credit), 0)
            FROM journal_lines jl
            JOIN accounts a ON jl.account_id = a.id
            JOIN journal_entries je ON jl.entry_id = je.id
            WHERE a.code LIKE '5%'
              AND je.entry_date >= :df AND je.entry_date <= :dt
        """),
        {"df": date_from, "dt": date_to},
    )
    cogs = float(cogs_result.scalar())

    total_expenses = sum(i.amount for i in expense_items)
    gross_profit = total_revenue - cogs
    net_profit = total_revenue - total_expenses

    return ProfitLossResponse(
        date_from=date_from,
        date_to=date_to,
        revenue_items=revenue_items or [ProfitLossItem(account_id="", account_code="4000", account_name="Sales Revenue", amount=order_total)],
        total_revenue=round(total_revenue, 2),
        expense_items=expense_items or [ProfitLossItem(account_id="", account_code="5000", account_name="Cost of Goods Sold", amount=round(cogs, 2))],
        total_expenses=round(total_expenses, 2),
        gross_profit=round(gross_profit, 2),
        net_profit=round(net_profit, 2),
        cogs=round(cogs, 2),
    )


@router.get("/balance-sheet", response_model=BalanceSheetResponse)
async def balance_sheet(
    as_of_date: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    if not as_of_date:
        as_of_date = date.today().isoformat()

    assets = await db.execute(
        text("""
            SELECT a.id, a.code, a.name, COALESCE(a.balance, 0) as amount
            FROM accounts a
            WHERE a.account_type = 'asset' AND (a.balance != 0 OR a.is_active = true)
            ORDER BY a.code
        """),
    )
    asset_items = [
        ProfitLossItem(account_id=r[0], account_code=r[1], account_name=r[2], amount=round(float(r[3]), 2))
        for r in assets.fetchall()
    ]

    liabilities = await db.execute(
        text("""
            SELECT a.id, a.code, a.name, COALESCE(a.balance, 0) as amount
            FROM accounts a
            WHERE a.account_type = 'liability' AND (a.balance != 0 OR a.is_active = true)
            ORDER BY a.code
        """),
    )
    liability_items = [
        ProfitLossItem(account_id=r[0], account_code=r[1], account_name=r[2], amount=round(float(r[3]), 2))
        for r in liabilities.fetchall()
    ]

    equities = await db.execute(
        text("""
            SELECT a.id, a.code, a.name, COALESCE(a.balance, 0) as amount
            FROM accounts a
            WHERE a.account_type = 'equity' AND (a.balance != 0 OR a.is_active = true)
            ORDER BY a.code
        """),
    )
    equity_items = [
        ProfitLossItem(account_id=r[0], account_code=r[1], account_name=r[2], amount=round(float(r[3]), 2))
        for r in equities.fetchall()
    ]

    total_assets = sum(i.amount for i in asset_items)
    total_liabilities = sum(i.amount for i in liability_items)
    total_equity = sum(i.amount for i in equity_items)

    return BalanceSheetResponse(
        date=as_of_date,
        asset_items=asset_items,
        total_assets=round(total_assets, 2),
        liability_items=liability_items,
        total_liabilities=round(total_liabilities, 2),
        equity_items=equity_items,
        total_equity=round(total_equity, 2),
        net_worth=round(total_assets - total_liabilities, 2),
    )


@router.get("/cash-book", response_model=CashBookResponse)
async def cash_book(
    account_id: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("accounting:read")),
):
    if not account_id:
        result = await db.execute(
            select(Account).where(Account.code.like("10%")).order_by(Account.code).limit(1)
        )
        cash_account = result.scalar_one_or_none()
        if not cash_account:
            raise HTTPException(status_code=404, detail="No cash/bank account found")
        account_id = str(cash_account.id)

    return await account_ledger(account_id, date_from, date_to, db, current_user)


@router.get("/sales-ledger", response_model=LedgerResponse)
async def sales_ledger(
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Account).where(Account.code == "4000")
    )
    account = result.scalar_one_or_none()
    if not account:
        raise HTTPException(status_code=404, detail="Sales Revenue account not found. Seed accounts first.")

    return await account_ledger(str(account.id), date_from, date_to, db, current_user)


@router.get("/purchase-ledger", response_model=LedgerResponse)
async def purchase_ledger(
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Account).where(Account.code == "2000")
    )
    account = result.scalar_one_or_none()
    if not account:
        raise HTTPException(status_code=404, detail="Accounts Payable account not found. Seed accounts first.")

    return await account_ledger(str(account.id), date_from, date_to, db, current_user)


@router.get("/aging-receivables")
async def aging_receivables(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            SELECT m.id, m.full_name, m.membership_number, m.phone,
                   m.total_purchases, m.credit_limit,
                   COALESCE(SUM(o.total_amount - o.paid_amount), 0) as outstanding,
                   MAX(o.created_at) as last_order_date,
                   COUNT(o.id) filter (
                       where o.payment_status != 'paid'
                       and o.total_amount > o.paid_amount
                   ) as unpaid_orders
            FROM members m
            LEFT JOIN orders o ON m.id = o.member_id
                AND o.status != 'cancelled'
                AND o.payment_status IN ('pending', 'partially_paid')
            WHERE m.status = 'active'
            GROUP BY m.id, m.full_name, m.membership_number, m.phone,
                     m.total_purchases, m.credit_limit
            HAVING COALESCE(SUM(o.total_amount - o.paid_amount), 0) > 0
            ORDER BY outstanding DESC
            LIMIT 100
        """)
    )
    rows = result.fetchall()
    today = date.today()
    items = []
    for r in rows:
        outstanding = float(r[6])
        last_order = r[7]
        if last_order:
            days_overdue = (today - last_order.date()).days if hasattr(last_order, 'date') else 0
        else:
            days_overdue = 0
        if days_overdue <= 30:
            bucket = "0-30 days"
        elif days_overdue <= 60:
            bucket = "31-60 days"
        elif days_overdue <= 90:
            bucket = "61-90 days"
        else:
            bucket = "90+ days"
        items.append({
            "member_id": str(r[0]), "name": r[1], "membership_number": r[2],
            "phone": r[3], "total_purchases": float(r[4]), "credit_limit": float(r[5]),
            "outstanding": outstanding,
            "last_order_date": str(last_order) if last_order else None,
            "days_overdue": days_overdue, "bucket": bucket, "unpaid_orders": r[8],
        })
    aging_summary = {"0-30 days": 0, "31-60 days": 0, "61-90 days": 0, "90+ days": 0}
    for i in items:
        aging_summary[i["bucket"]] += i["outstanding"]
    return {
        "total_outstanding": sum(i["outstanding"] for i in items),
        "aging_summary": aging_summary,
        "at_risk_count": sum(1 for i in items if i["days_overdue"] > 60),
        "items": items,
    }


@router.get("/aging-payables")
async def aging_payables(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            SELECT v.id, v.company_name, v.contact_person, v.phone,
                   v.due_balance,
                   MAX(po.created_at) as last_po_date,
                   COUNT(po.id) filter (
                       where po.status IN ('approved', 'partially_received')
                   ) as pending_pos
            FROM vendors v
            LEFT JOIN purchase_orders po ON v.id = po.vendor_id
                AND po.status NOT IN ('received', 'cancelled')
            WHERE v.is_active = TRUE AND v.due_balance > 0
            GROUP BY v.id, v.company_name, v.contact_person, v.phone, v.due_balance
            ORDER BY v.due_balance DESC
            LIMIT 100
        """)
    )
    rows = result.fetchall()
    today = date.today()
    items = []
    for r in rows:
        due_balance = float(r[4])
        last_po = r[5]
        if last_po:
            days_overdue = (today - last_po.date()).days if hasattr(last_po, 'date') else 0
        else:
            days_overdue = 0
        if days_overdue <= 30:
            bucket = "0-30 days"
        elif days_overdue <= 60:
            bucket = "31-60 days"
        elif days_overdue <= 90:
            bucket = "61-90 days"
        else:
            bucket = "90+ days"
        items.append({
            "vendor_id": str(r[0]), "company_name": r[1], "contact_person": r[2],
            "phone": r[3], "due_balance": due_balance,
            "last_po_date": str(last_po) if last_po else None,
            "days_overdue": days_overdue, "bucket": bucket, "pending_pos": r[6],
        })
    aging_summary = {"0-30 days": 0, "31-60 days": 0, "61-90 days": 0, "90+ days": 0}
    for i in items:
        aging_summary[i["bucket"]] += i["due_balance"]
    return {
        "total_payable": sum(i["due_balance"] for i in items),
        "aging_summary": aging_summary,
        "overdue_count": sum(1 for i in items if i["days_overdue"] > 30),
        "items": items,
    }


@router.get("/financial-ratios")
async def financial_ratios(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.ASSET))
    total_assets = float(result.scalar() or 0)
    result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.LIABILITY))
    total_liabilities = float(result.scalar() or 0)
    result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.EQUITY))
    total_equity = float(result.scalar() or 0)
    result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.REVENUE))
    total_revenue = float(result.scalar() or 0)
    result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.EXPENSE))
    total_expenses = float(result.scalar() or 0)

    ca_result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.ASSET, Account.code.like("1%")))
    ca = float(ca_result.scalar() or 0)
    cl_result = await db.execute(select(func.sum(Account.balance)).where(Account.account_type == AccountType.LIABILITY, Account.code.like("2%")))
    cl = float(cl_result.scalar() or 0)

    net_profit = total_revenue - total_expenses
    return {
        "liquidity": {
            "current_ratio": round(ca / cl, 2) if cl > 0 else None,
            "quick_ratio": round(ca * 0.7 / cl, 2) if cl > 0 else None,
            "working_capital": round(ca - cl, 2),
            "interpretation": f"Current ratio: {'Healthy' if cl > 0 and ca / cl >= 1.5 else 'Needs attention' if cl > 0 and ca / cl >= 1 else 'Critical' if cl > 0 else 'N/A'}",
        },
        "solvency": {
            "debt_to_equity": round(total_liabilities / total_equity, 2) if total_equity > 0 else None,
            "interpretation": f"D/E: {'Low risk' if total_equity > 0 and total_liabilities / total_equity <= 1 else 'Moderate' if total_equity > 0 and total_liabilities / total_equity <= 2 else 'High leverage' if total_equity > 0 else 'N/A'}",
        },
        "profitability": {
            "net_profit_margin_pct": round(net_profit / total_revenue * 100, 2) if total_revenue > 0 else None,
            "return_on_equity_pct": round(net_profit / total_equity * 100, 2) if total_equity > 0 else None,
            "net_profit": net_profit, "total_revenue": total_revenue, "total_expenses": total_expenses,
        },
        "summary": {"total_assets": total_assets, "total_liabilities": total_liabilities, "total_equity": total_equity},
    }
