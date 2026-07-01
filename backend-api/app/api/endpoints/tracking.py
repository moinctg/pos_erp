from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from pydantic import BaseModel

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.tracking import DeliveryTracking
from app.models.user import User

router = APIRouter(prefix="/tracking", tags=["Tracking"])


class LocationUpdate(BaseModel):
    order_id: str
    latitude: float
    longitude: float
    accuracy: float | None = None
    bearing: float | None = None
    speed: float | None = None


@router.post("/location")
async def update_location(
    data: LocationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    track = DeliveryTracking(
        order_id=data.order_id,
        delivery_boy_id=current_user.id,
        latitude=data.latitude,
        longitude=data.longitude,
        accuracy=data.accuracy,
        bearing=data.bearing,
        speed=data.speed,
    )
    db.add(track)
    await db.flush()
    return {"message": "Location recorded"}


@router.get("/{order_id}")
async def get_tracking(
    order_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DeliveryTracking)
        .where(DeliveryTracking.order_id == order_id)
        .order_by(DeliveryTracking.recorded_at.desc())
        .limit(1)
    )
    track = result.scalar_one_or_none()
    if not track:
        raise HTTPException(status_code=404, detail="No tracking data")
    return {
        "latitude": track.latitude,
        "longitude": track.longitude,
        "accuracy": track.accuracy,
        "bearing": track.bearing,
        "speed": track.speed,
        "recorded_at": str(track.recorded_at),
    }


@router.get("/{order_id}/history")
async def get_tracking_history(
    order_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DeliveryTracking)
        .where(DeliveryTracking.order_id == order_id)
        .order_by(DeliveryTracking.recorded_at.asc())
    )
    tracks = result.scalars().all()
    return [
        {
            "latitude": t.latitude,
            "longitude": t.longitude,
            "recorded_at": str(t.recorded_at),
        }
        for t in tracks
    ]
