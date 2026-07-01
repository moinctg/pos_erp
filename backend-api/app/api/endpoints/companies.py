from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.company import Company, InterCompanyTransaction
from app.models.user import User

router = APIRouter(prefix="/companies", tags=["Companies"])


class CompanyCreate(BaseModel):
    code: str
    name: str
    legal_name: str | None = None
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    currency: str = "BDT"
    parent_id: str | None = None
    tax_id: str | None = None


class CompanyResponse(BaseModel):
    id: str
    code: str
    name: str
    legal_name: str | None
    currency: str
    parent_id: str | None
    is_active: bool
    tax_id: str | None

    model_config = {"from_attributes": True}


@router.get("/")
async def list_companies(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Company).where(Company.is_active == True))
    return [
        {"id": str(c.id), "code": c.code, "name": c.name, "legal_name": c.legal_name,
         "currency": c.currency, "parent_id": str(c.parent_id) if c.parent_id else None,
         "is_active": c.is_active, "tax_id": c.tax_id}
        for c in result.scalars().all()
    ]


@router.post("/", status_code=201)
async def create_company(
    data: CompanyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = await db.execute(select(Company).where(Company.code == data.code))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Company code already exists")

    company = Company(**data.model_dump())
    db.add(company)
    await db.flush()
    await db.refresh(company)
    return {"id": str(company.id), "code": company.code, "name": company.name}


@router.get("/consolidated")
async def consolidated_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    companies = await db.execute(select(Company).where(Company.is_active == True))
    companies = companies.scalars().all()

    from app.models.accounting import JournalEntry, JournalLine, Account
    result = {}
    for c in companies:
        entries = await db.execute(
            select(func.sum(JournalLine.debit), func.sum(JournalLine.credit))
            .select_from(JournalLine)
            .join(JournalEntry)
            .where(JournalEntry.company_id == c.id)
        )
        debits, credits = entries.first()
        result[c.code] = {
            "name": c.name,
            "currency": c.currency,
            "total_debits": float(debits or 0),
            "total_credits": float(credits or 0),
        }

    return {
        "companies": result,
        "consolidated_debits": sum(v["total_debits"] for v in result.values()),
        "consolidated_credits": sum(v["total_credits"] for v in result.values()),
    }
