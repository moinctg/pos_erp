from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.budget import Budget, BudgetScenario
from app.models.accounting import Account, JournalEntry, JournalLine
from app.models.user import User

router = APIRouter(prefix="/budgets", tags=["Budgets"])


class BudgetCreate(BaseModel):
    account_id: str
    fiscal_year: int
    month: int | None = None
    budget_amount: float
    notes: str | None = None


class BudgetScenarioCreate(BaseModel):
    name: str
    description: str | None = None
    fiscal_year: int


@router.post("/")
async def create_budget(
    data: BudgetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = await db.execute(select(Account).where(Account.id == data.account_id))
    if not account.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Account not found")

    budget = Budget(
        account_id=data.account_id,
        fiscal_year=data.fiscal_year,
        month=data.month,
        budget_amount=data.budget_amount,
        notes=data.notes,
        created_by=current_user.id,
    )
    db.add(budget)
    await db.flush()
    await db.refresh(budget)
    return {"id": str(budget.id), "account_id": str(budget.account_id), "amount": budget.budget_amount}


@router.get("/variance")
async def budget_variance(
    fiscal_year: int,
    month: int | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Budget).where(Budget.fiscal_year == fiscal_year)
    if month:
        query = query.where(Budget.month == month)
    budgets = await db.execute(query)
    budgets = budgets.scalars().all()

    result = []
    for b in budgets:
        actual = await db.execute(
            select(func.sum(JournalLine.debit), func.sum(JournalLine.credit))
            .select_from(JournalLine)
            .where(JournalLine.account_id == b.account_id)
        )
        debits, credits = actual.first()

        account = await db.execute(select(Account).where(Account.id == b.account_id))
        a = account.scalar_one_or_none()

        actual_amount = float((debits or 0) - (credits or 0))
        variance = b.budget_amount - actual_amount
        variance_pct = (variance / b.budget_amount * 100) if b.budget_amount else 0

        result.append({
            "account_code": a.code if a else "",
            "account_name": a.name if a else "",
            "budget": b.budget_amount,
            "actual": actual_amount,
            "variance": variance,
            "variance_pct": round(variance_pct, 2),
        })

    total_budget = sum(r["budget"] for r in result)
    total_actual = sum(r["actual"] for r in result)
    return {
        "items": result,
        "totals": {"budget": total_budget, "actual": total_actual, "variance": total_budget - total_actual},
    }
