import random
import string
from datetime import datetime, date
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.customer import Customer
from app.models.user import User

router = APIRouter(prefix="/customers", tags=["Customers"])


def generate_customer_id() -> str:
    return "CUS" + "".join(random.choices(string.digits, k=6))


class CustomerCreate(BaseModel):
    name: str
    phone: str
    email: str | None = None
    address: str | None = None
    birthday: str | None = None
    gender: str | None = None
    notes: str | None = None


class CustomerResponse(BaseModel):
    id: UUID
    customer_id: str
    name: str | None
    phone: str | None
    email: str | None
    address: str | None
    birthday: date | None
    gender: str | None
    notes: str | None
    total_purchases: float
    purchase_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class CustomerListResponse(BaseModel):
    items: list[CustomerResponse]
    total: int
    page: int
    size: int


@router.get("/", response_model=CustomerListResponse)
async def list_customers(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    query = select(Customer)
    if search:
        term = f"%{search.strip()}%"
        query = query.where(
            or_(
                Customer.name.ilike(term),
                Customer.phone.ilike(term),
                Customer.email.ilike(term),
                Customer.customer_id.ilike(term),
            )
        )

    total = (await db.execute(select(func.count(Customer.id)).select_from(query.subquery()))).scalar()
    result = await db.execute(
        query.order_by(Customer.created_at.desc()).offset((page - 1) * size).limit(size)
    )
    items = result.scalars().all()
    return {"items": items, "total": total or 0, "page": page, "size": size}


@router.get("/{customer_id}", response_model=CustomerResponse)
async def get_customer(
    customer_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:read")),
):
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.post("/", response_model=CustomerResponse, status_code=201)
async def create_customer(
    data: CustomerCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("pos:write")),
):
    existing = (
        await db.execute(select(Customer).where(Customer.phone == data.phone.strip()))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="A customer with this phone number already exists")

    customer = Customer(
        customer_id=generate_customer_id(),
        name=data.name,
        phone=data.phone.strip(),
        email=data.email,
        address=data.address,
        gender=data.gender,
        notes=data.notes,
    )
    db.add(customer)
    await db.flush()
    await db.refresh(customer)
    return customer
