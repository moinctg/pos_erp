from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.company import Company, InterCompanyTransaction
from app.models.user import User

router = APIRouter(prefix="/companies", tags=["Companies"])


class CompanyCreate(BaseModel):
    code: str
    name: str
    name_bn: Optional[str] = None
    legal_name: Optional[str] = None
    legal_name_bn: Optional[str] = None
    address: Optional[str] = None
    address_bn: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    currency: str = "BDT"
    parent_id: Optional[str] = None
    tax_id: Optional[str] = None
    bin: Optional[str] = None
    logo_url: Optional[str] = None
    pos_printer: Optional[str] = None
    pos_receipt_header: Optional[str] = None
    pos_receipt_footer: Optional[str] = None
    barcode_format: str = "CODE128"


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    name_bn: Optional[str] = None
    legal_name: Optional[str] = None
    legal_name_bn: Optional[str] = None
    address: Optional[str] = None
    address_bn: Optional[str] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    currency: Optional[str] = None
    tax_id: Optional[str] = None
    bin: Optional[str] = None
    logo_url: Optional[str] = None
    pos_printer: Optional[str] = None
    pos_receipt_header: Optional[str] = None
    pos_receipt_footer: Optional[str] = None
    barcode_format: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/")
async def list_companies(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Company).where(Company.is_active == True))
    companies = []
    for c in result.scalars().all():
        companies.append({
            "id": str(c.id), "code": c.code, "name": c.name, "name_bn": c.name_bn,
            "legal_name": c.legal_name, "legal_name_bn": c.legal_name_bn,
            "address": c.address, "address_bn": c.address_bn,
            "phone": c.phone, "mobile": c.mobile, "email": c.email, "website": c.website,
            "currency": c.currency,
            "parent_id": str(c.parent_id) if c.parent_id else None,
            "is_active": c.is_active, "tax_id": c.tax_id, "bin": c.bin,
            "logo_url": c.logo_url,
            "pos_printer": c.pos_printer,
            "pos_receipt_header": c.pos_receipt_header,
            "pos_receipt_footer": c.pos_receipt_footer,
            "barcode_format": c.barcode_format,
        })
    return companies


@router.get("/default")
async def get_default_company(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Company).where(Company.is_active == True).limit(1))
    c = result.scalar_one_or_none()
    if not c:
        return None
    return {
        "id": str(c.id), "code": c.code, "name": c.name, "name_bn": c.name_bn,
        "legal_name": c.legal_name, "legal_name_bn": c.legal_name_bn,
        "address": c.address, "address_bn": c.address_bn,
        "phone": c.phone, "mobile": c.mobile, "email": c.email, "website": c.website,
        "currency": c.currency,
        "parent_id": str(c.parent_id) if c.parent_id else None,
        "is_active": c.is_active, "tax_id": c.tax_id, "bin": c.bin,
        "logo_url": c.logo_url,
        "pos_printer": c.pos_printer,
        "pos_receipt_header": c.pos_receipt_header,
        "pos_receipt_footer": c.pos_receipt_footer,
        "barcode_format": c.barcode_format,
    }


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


@router.put("/{company_id}")
async def update_company(
    company_id: str,
    data: CompanyUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from uuid import UUID
    result = await db.execute(select(Company).where(Company.id == UUID(company_id)))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(company, key, value)

    await db.flush()
    await db.refresh(company)
    return {
        "id": str(company.id), "code": company.code, "name": company.name,
        "name_bn": company.name_bn, "legal_name": company.legal_name,
        "address": company.address, "address_bn": company.address_bn,
        "phone": company.phone, "mobile": company.mobile, "email": company.email,
        "website": company.website,
        "currency": company.currency, "tax_id": company.tax_id, "bin": company.bin,
        "pos_printer": company.pos_printer,
        "pos_receipt_header": company.pos_receipt_header,
        "pos_receipt_footer": company.pos_receipt_footer,
        "barcode_format": company.barcode_format,
    }


@router.post("/{company_id}/logo", status_code=200)
async def upload_company_logo(
    company_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from uuid import UUID
    import os

    result = await db.execute(select(Company).where(Company.id == UUID(company_id)))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    allowed = {"png", "jpg", "jpeg", "webp", "svg"}
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in allowed:
        raise HTTPException(status_code=400, detail="Only png/jpg/webp/svg images allowed")

    upload_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        "static", "uploads", "logos",
    )
    os.makedirs(upload_dir, exist_ok=True)
    filename = f"company-{company.id}.{ext}"
    path = os.path.join(upload_dir, filename)
    content = await file.read()
    with open(path, "wb") as f:
        f.write(content)

    company.logo_url = f"/uploads/logos/{filename}"
    await db.flush()
    await db.refresh(company)
    return {"id": str(company.id), "logo_url": company.logo_url}
async def seed_company(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = await db.execute(select(Company).where(Company.is_active == True))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="A company already exists")

    company = Company(
        code="BCCM",
        name="Barakah Consumers Cloud Mart",
        name_bn="বারাকাহ কনজ্যুমারস ক্লাউড মার্ট",
        legal_name="Barakah Consumers Cloud Mart",
        legal_name_bn="বারাকাহ কনজ্যুমারস ক্লাউড মার্ট",
        address="Parade Maidan East Side, Taksah Mia Jame Mosjid, Chowkbazar, Chattogram",
        address_bn="প্যারেড ময়দান পূর্ব পাশে, টাকশাহ মিয়া জামে মসজিদ সংলগ্ন, চকবাজার, চট্টগ্রাম",
        phone="+8801234567890",
        mobile="+8801234567890",
        email="info@barakah.cloud",
        website="https://barakah.cloud",
        currency="BDT",
        tax_id="BIN-123456",
        bin="BIN-123456",
        pos_receipt_header="Barakah Consumers Cloud Mart\nপ্যারেড ময়দান পূর্ব পাশে, চকবাজার, চট্টগ্রাম\nTel: +8801234567890",
        pos_receipt_footer="Thank you for shopping with us!\nধন্যবাদ!\nwww.barakah.cloud",
        barcode_format="CODE128",
    )
    db.add(company)
    await db.flush()
    await db.refresh(company)
    return {
        "id": str(company.id), "code": company.code, "name": company.name,
        "name_bn": company.name_bn,
    }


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
