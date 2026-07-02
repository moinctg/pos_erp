from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.models.shipping_address import ShippingAddress
from app.models.member import Member, MembershipStatus
from app.api.endpoints.orders import get_current_member

router = APIRouter(prefix="/addresses", tags=["Addresses"])


class AddressCreate(BaseModel):
    label: str | None = None
    recipient_name: str
    recipient_phone: str
    address_line1: str
    address_line2: str | None = None
    city: str
    state: str | None = None
    postal_code: str | None = None
    country: str = "Bangladesh"
    is_default: bool = False
    instructions: str | None = None


class AddressUpdate(BaseModel):
    label: str | None = None
    recipient_name: str | None = None
    recipient_phone: str | None = None
    address_line1: str | None = None
    address_line2: str | None = None
    city: str | None = None
    state: str | None = None
    postal_code: str | None = None
    country: str | None = None
    is_default: bool | None = None
    instructions: str | None = None


@router.get("/")
async def list_addresses(
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(ShippingAddress)
        .where(ShippingAddress.member_id == current_member.id)
        .order_by(ShippingAddress.is_default.desc(), ShippingAddress.created_at.desc())
    )
    return result.scalars().all()


@router.post("/", status_code=201)
async def create_address(
    data: AddressCreate,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    if data.is_default:
        await db.execute(
            select(ShippingAddress)
            .where(ShippingAddress.member_id == current_member.id, ShippingAddress.is_default == True)
        )
        existing = (await db.execute(
            select(ShippingAddress)
            .where(ShippingAddress.member_id == current_member.id, ShippingAddress.is_default == True)
        )).scalars().all()
        for addr in existing:
            addr.is_default = False

    address = ShippingAddress(member_id=current_member.id, **data.model_dump())
    db.add(address)
    await db.flush()
    await db.refresh(address)
    return address


@router.get("/{address_id}")
async def get_address(
    address_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(ShippingAddress).where(
            ShippingAddress.id == address_id,
            ShippingAddress.member_id == current_member.id,
        )
    )
    address = result.scalar_one_or_none()
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")
    return address


@router.put("/{address_id}")
async def update_address(
    address_id: str,
    data: AddressUpdate,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(ShippingAddress).where(
            ShippingAddress.id == address_id,
            ShippingAddress.member_id == current_member.id,
        )
    )
    address = result.scalar_one_or_none()
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")

    update_data = data.model_dump(exclude_unset=True)
    if update_data.get("is_default"):
        existing = (await db.execute(
            select(ShippingAddress)
            .where(ShippingAddress.member_id == current_member.id, ShippingAddress.is_default == True)
        )).scalars().all()
        for addr in existing:
            if addr.id != address.id:
                addr.is_default = False

    for key, value in update_data.items():
        setattr(address, key, value)
    await db.flush()
    await db.refresh(address)
    return address


@router.delete("/{address_id}")
async def delete_address(
    address_id: str,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(ShippingAddress).where(
            ShippingAddress.id == address_id,
            ShippingAddress.member_id == current_member.id,
        )
    )
    address = result.scalar_one_or_none()
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")
    await db.delete(address)
    await db.flush()
    return {"message": "Address deleted"}
