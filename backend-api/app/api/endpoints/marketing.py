from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.trigger import DripCampaign, TriggerEvent
from app.models.user import User

router = APIRouter(prefix="/marketing", tags=["Marketing Automation"])


class DripCreate(BaseModel):
    name: str
    trigger_event: str
    delay_hours: int = 0
    notification_type: str = "sms"
    subject: str | None = None
    message_template: str


@router.get("/drips")
async def list_drips(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(DripCampaign).order_by(DripCampaign.created_at.desc()))
    return result.scalars().all()


@router.post("/drips", status_code=201)
async def create_drip(
    data: DripCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    drip = DripCampaign(
        name=data.name,
        trigger_event=TriggerEvent(data.trigger_event),
        delay_hours=data.delay_hours,
        notification_type=data.notification_type,
        subject=data.subject,
        message_template=data.message_template,
    )
    db.add(drip)
    await db.flush()
    await db.refresh(drip)
    return drip


@router.delete("/drips/{drip_id}")
async def delete_drip(
    drip_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(DripCampaign).where(DripCampaign.id == drip_id))
    drip = result.scalar_one_or_none()
    if not drip:
        raise HTTPException(status_code=404, detail="Drip campaign not found")
    await db.delete(drip)
    await db.flush()
    return {"message": "Drip campaign deleted"}
