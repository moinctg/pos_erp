from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import date, timedelta
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.subscription import RecurringOrder, SubscriptionFrequency, SubscriptionStatus
from app.models.member import Member

from app.models.product import Product
from app.models.user import User

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])


class SubscriptionCreate(BaseModel):
    member_id: str
    product_id: str
    quantity: float
    frequency: str
    delivery_method: str = "pickup"
    delivery_address: str | None = None
    notes: str | None = None
    auto_pay: bool = False


class SubscriptionResponse(BaseModel):
    id: str
    member_id: str
    product_id: str
    product_name: str | None = None
    quantity: float
    frequency: str
    next_delivery_date: str
    last_delivery_date: str | None = None
    status: str
    delivery_method: str
    auto_pay: bool
    created_at: str

    model_config = {"from_attributes": True}


def calc_next_date(freq: SubscriptionFrequency) -> date:
    today = date.today()
    if freq == SubscriptionFrequency.DAILY: return today + timedelta(days=1)
    if freq == SubscriptionFrequency.WEEKLY: return today + timedelta(weeks=1)
    if freq == SubscriptionFrequency.BIWEEKLY: return today + timedelta(weeks=2)
    if freq == SubscriptionFrequency.MONTHLY: return today + timedelta(days=30)
    if freq == SubscriptionFrequency.QUARTERLY: return today + timedelta(days=90)
    return today + timedelta(days=30)


@router.get("/")
async def list_subscriptions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(RecurringOrder).order_by(RecurringOrder.created_at.desc())
    )
    subs = result.scalars().all()
    output = []
    for s in subs:
        product = await db.execute(select(Product).where(Product.id == s.product_id))
        p = product.scalar_one_or_none()
        output.append({
            "id": str(s.id), "member_id": str(s.member_id), "product_id": str(s.product_id),
            "product_name": p.name if p else None, "quantity": s.quantity,
            "frequency": s.frequency.value, "next_delivery_date": str(s.next_delivery_date),
            "last_delivery_date": str(s.last_delivery_date) if s.last_delivery_date else None,
            "status": s.status.value, "delivery_method": s.delivery_method, "auto_pay": s.auto_pay,
            "created_at": str(s.created_at),
        })
    return output


@router.post("/", status_code=201)
async def create_subscription(
    data: SubscriptionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = await db.execute(select(Product).where(Product.id == data.product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    member = await db.execute(select(Member).where(Member.id == data.member_id))
    if not member.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    sub = RecurringOrder(
        member_id=data.member_id,
        product_id=data.product_id,
        quantity=data.quantity,
        frequency=SubscriptionFrequency(data.frequency),
        next_delivery_date=calc_next_date(SubscriptionFrequency(data.frequency)),
        delivery_method=data.delivery_method,
        delivery_address=data.delivery_address,
        notes=data.notes,
        auto_pay=data.auto_pay,
    )
    db.add(sub)
    await db.flush()
    await db.refresh(sub)
    return {"id": str(sub.id), "next_delivery_date": str(sub.next_delivery_date)}


@router.post("/{sub_id}/cancel")
async def cancel_subscription(
    sub_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(RecurringOrder).where(RecurringOrder.id == sub_id))
    sub = result.scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    sub.status = SubscriptionStatus.CANCELLED
    sub.cancelled_at = None
    await db.flush()
    return {"message": "Subscription cancelled"}
