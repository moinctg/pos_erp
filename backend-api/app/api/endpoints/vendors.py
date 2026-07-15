from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, text
from uuid import uuid4
import random, string

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.models.vendor import Vendor
from app.models.user import User
from app.schemas.vendor import VendorCreate, VendorUpdate, VendorResponse, VendorListResponse

router = APIRouter(prefix="/vendors", tags=["Vendors"])


def generate_vendor_code() -> str:
    return "VEN" + "".join(random.choices(string.digits, k=6))


@router.get("/", response_model=VendorListResponse)
async def list_vendors(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:read")),
):
    query = select(Vendor)
    if search:
        query = query.where(
            or_(
                Vendor.company_name.ilike(f"%{search}%"),
                Vendor.phone.ilike(f"%{search}%"),
                Vendor.contact_person.ilike(f"%{search}%"),
            )
        )

    total = (await db.execute(select(func.count(Vendor.id)).where(query.whereclause) if query.whereclause else select(func.count(Vendor.id)))).scalar()
    query = query.order_by(Vendor.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    vendors = result.scalars().all()

    return VendorListResponse(items=vendors, total=total or 0, page=page, size=size)


@router.get("/{vendor_id}", response_model=VendorResponse)
async def get_vendor(
    vendor_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:read")),
):
    result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
    vendor = result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor


@router.post("/", response_model=VendorResponse, status_code=201)
async def create_vendor(
    data: VendorCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:write")),
):
    existing = await db.execute(select(Vendor).where(Vendor.phone == data.phone))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Vendor with this phone already exists")

    vendor = Vendor(**data.model_dump(), vendor_code=generate_vendor_code())
    db.add(vendor)
    await db.flush()
    await db.refresh(vendor)
    return vendor


@router.put("/{vendor_id}", response_model=VendorResponse)
async def update_vendor(
    vendor_id: str,
    data: VendorUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:write")),
):
    result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
    vendor = result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(vendor, key, val)

    await db.flush()
    await db.refresh(vendor)
    return vendor


@router.delete("/{vendor_id}")
async def delete_vendor(
    vendor_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:delete")),
):
    result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
    vendor = result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    await db.delete(vendor)
    await db.flush()
    return {"message": "Vendor deleted"}


@router.get("/scorecard")
async def vendor_scorecard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("vendor:read")),
):
    from datetime import datetime, timezone, timedelta
    result = await db.execute(select(Vendor))
    vendors = result.scalars().all()
    output = []
    for v in vendors:
        purchases = await db.execute(
            text("""
                SELECT COUNT(*), COALESCE(AVG(EXTRACT(EPOCH FROM (po.delivered_at - po.order_date)) / 86400), 0) as avg_lead,
                       COALESCE(AVG(pr.quality_score), 0) as avg_quality
                FROM purchase_orders po
                LEFT JOIN purchase_receipts pr ON po.id = pr.purchase_order_id
                WHERE po.vendor_id = :vid AND po.status = 'received'
            """),
            {"vid": v.id},
        )
        row = purchases.fetchone()
        order_count = row[0] or 0
        avg_lead = float(row[1] or 0)
        avg_quality = float(row[2] or 0)

        price_ratio = 1.0
        if order_count > 0:
            from app.models.vendor import VendorProduct
            vp = await db.execute(
                select(VendorProduct).where(VendorProduct.vendor_id == v.id)
            )
            products = vp.scalars().all()
            if products:
                avg_price = sum(p.price for p in products) / len(products)
                price_ratio = min(avg_price / 100, 2.0) if avg_price > 0 else 1.0

        quality_score = avg_quality * 40
        lead_score = max(0, 100 - avg_lead * 5) * 30
        price_score = max(0, 100 - (price_ratio - 1) * 100) * 20
        comm_score = 10
        total_score = (quality_score + lead_score + price_score + comm_score) / 100

        output.append({
            "vendor_id": str(v.id),
            "name": v.name,
            "contact_person": v.contact_person,
            "phone": v.phone,
            "total_orders": order_count,
            "avg_lead_days": round(avg_lead, 1),
            "avg_quality_rating": round(avg_quality, 2),
            "scores": {
                "quality": round(quality_score / 100, 2),
                "delivery_time": round(lead_score / 100, 2),
                "pricing": round(price_score / 100, 2),
                "communication": round(comm_score / 100, 2),
            },
            "total_score": round(total_score, 2),
            "tier": "Platinum" if total_score >= 4 else "Gold" if total_score >= 3 else "Silver" if total_score >= 2 else "Bronze",
        })

    return sorted(output, key=lambda x: x["total_score"], reverse=True)
