import asyncio
import random
import string
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from uuid import uuid4
from datetime import datetime, timezone, date

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.core.security import create_access_token, decode_token
from app.core.audit import log_audit
from app.models.member import Member, MemberFamily, MemberContribution, MemberCard, MembershipStatus
from app.models.document import Document, DocumentType, DocumentStatus
from app.models.user import User
from app.models.audit_log import AuditAction
from app.schemas.member import (
    MemberCreate, MemberUpdate, MemberResponse, MemberListResponse,
    MemberFamilyCreate, MemberFamilyResponse,
    MemberContributionCreate, MemberContributionResponse,
    MemberCardResponse, MemberCardData, CardOrderSummary, PurchasePeriodStats
)
from app.models.order import Order
from app.schemas.document import DocumentResponse, KYCVerificationRequest

router = APIRouter(prefix="/members", tags=["Members"])


def generate_member_id() -> str:
    import random, string
    return "MEM" + "".join(random.choices(string.digits, k=6))


def generate_membership_number() -> str:
    import random, string
    return "MS" + "".join(random.choices(string.digits, k=8))


@router.get("/", response_model=MemberListResponse)
async def list_members(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    query = select(Member).options(
        selectinload(Member.family_members),
        selectinload(Member.member_card),
    )

    if search:
        query = query.where(
            or_(
                Member.full_name.ilike(f"%{search}%"),
                Member.phone.ilike(f"%{search}%"),
                Member.member_id.ilike(f"%{search}%"),
                Member.membership_number.ilike(f"%{search}%"),
            )
        )
    if status:
        query = query.where(Member.status == status)

    total_q = select(func.count(Member.id))
    if search or status:
        total_q = total_q.where(query.whereclause)
    total = (await db.execute(total_q)).scalar()

    query = query.order_by(Member.created_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    members = result.scalars().all()

    return MemberListResponse(items=members, total=total or 0, page=page, size=size)


@router.get("/{member_id}", response_model=MemberResponse)
async def get_member(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    query = select(Member).options(
        selectinload(Member.family_members),
        selectinload(Member.member_card),
        selectinload(Member.contributions),
    ).where(Member.id == member_id)

    result = await db.execute(query)
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


@router.get("/{member_id}/card", response_model=MemberCardData)
async def get_member_card(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    from datetime import timedelta
    from sqlalchemy import func as sa_func

    result = await db.execute(
        select(Member).options(selectinload(Member.member_card)).where(Member.id == member_id)
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    now = datetime.now(timezone.utc)
    week_start = now - timedelta(days=now.weekday())
    month_start = now.replace(day=1)
    year_start = now.replace(month=1, day=1)

    async def period_stats(start_date):
        q = select(
            sa_func.count(Order.id),
            sa_func.coalesce(sa_func.sum(Order.total_amount), 0),
        ).where(
            Order.member_id == member.id,
            Order.status.in_(["completed", "delivered"]),
            Order.created_at >= start_date,
        )
        r = await db.execute(q)
        row = r.one()
        return PurchasePeriodStats(total_count=row[0], total_amount=float(row[1]))

    lifetime_q = select(
        sa_func.count(Order.id),
        sa_func.coalesce(sa_func.sum(Order.total_amount), 0),
    ).where(
        Order.member_id == member.id,
        Order.status.in_(["completed", "delivered"]),
    )
    r = await db.execute(lifetime_q)
    row = r.one()
    lifetime = PurchasePeriodStats(total_count=row[0], total_amount=float(row[1]))

    this_week, this_month, this_year = await asyncio.gather(
        period_stats(week_start),
        period_stats(month_start),
        period_stats(year_start),
    )

    orders_result = await db.execute(
        select(Order)
        .where(Order.member_id == member.id)
        .order_by(Order.created_at.desc())
        .limit(5)
    )
    recent = [
        CardOrderSummary(
            id=str(o.id), order_number=o.order_number,
            total_amount=o.total_amount, created_at=o.created_at, status=o.status.value,
        )
        for o in orders_result.scalars().all()
    ]

    return MemberCardData(
        id=member.id,
        member_id=member.member_id,
        membership_number=member.membership_number,
        full_name=member.full_name,
        phone=member.phone,
        email=member.email,
        date_of_birth=member.date_of_birth,
        gender=member.gender,
        blood_group=member.blood_group,
        present_address=member.present_address,
        division=member.division,
        district=member.district,
        profile_image=member.profile_image,
        status=member.status.value if member.status else "active",
        credit_limit=member.credit_limit or 0,
        credit_balance=member.credit_balance or 0,
        loyalty_points=member.loyalty_points or 0,
        total_purchases=member.total_purchases or 0,
        purchase_count=member.purchase_count or 0,
        join_date=member.join_date,
        member_card=member.member_card,
        lifetime=lifetime,
        this_week=this_week,
        this_month=this_month,
        this_year=this_year,
        recent_orders=recent,
    )


@router.post("/", response_model=MemberResponse, status_code=201)
async def create_member(
    data: MemberCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    existing = await db.execute(select(Member).where(Member.phone == data.phone))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Phone already registered")

    member = Member(
        member_id=generate_member_id(),
        membership_number=generate_membership_number(),
        **data.model_dump(),
        status=MembershipStatus.PENDING,
    )
    db.add(member)

    card = MemberCard(
        member_id=member.id,
        card_number=f"CRD-{member.member_id}",
        qr_code_data=f"member:{member.member_id}",
    )
    db.add(card)
    await db.flush()
    await db.refresh(member)

    result = await db.execute(
        select(Member).options(selectinload(Member.family_members), selectinload(Member.member_card))
        .where(Member.id == member.id)
    )
    return result.scalar_one()


@router.put("/{member_id}", response_model=MemberResponse)
async def update_member(
    member_id: str,
    data: MemberUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(member, key, val)

    await db.flush()
    await db.refresh(member)

    result = await db.execute(
        select(Member).options(selectinload(Member.family_members), selectinload(Member.member_card))
        .where(Member.id == member.id)
    )
    return result.scalar_one()


@router.post("/{member_id}/approve", response_model=MemberResponse)
async def approve_member(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    member.status = MembershipStatus.ACTIVE
    member.approved_by = current_user.id
    member.approved_at = datetime.now(timezone.utc)

    await db.flush()
    await db.refresh(member)
    return member


@router.post("/{member_id}/family", response_model=MemberFamilyResponse, status_code=201)
async def add_family_member(
    member_id: str,
    data: MemberFamilyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    family = MemberFamily(member_id=member_id, **data.model_dump())
    db.add(family)
    await db.flush()
    await db.refresh(family)
    return family


@router.get("/{member_id}/contributions", response_model=list[MemberContributionResponse])
async def get_contributions(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    result = await db.execute(
        select(MemberContribution).where(MemberContribution.member_id == member_id)
        .order_by(MemberContribution.paid_at.desc())
    )
    return result.scalars().all()


@router.post("/{member_id}/contributions", response_model=MemberContributionResponse, status_code=201)
async def add_contribution(
    member_id: str,
    data: MemberContributionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    contribution = MemberContribution(member_id=member_id, **data.model_dump())
    member.total_contribution += data.amount
    db.add(contribution)
    await db.flush()
    await db.refresh(contribution)
    return contribution


class MemberRegisterRequest(BaseModel):
    full_name: str
    phone: str
    email: str | None = None
    nid_number: str | None = None
    date_of_birth: str | None = None
    gender: str | None = None
    occupation: str | None = None
    present_address: str | None = None
    permanent_address: str | None = None
    division: str | None = None
    district: str | None = None
    upazila: str | None = None
    monthly_contribution: float = 0.0


class MemberLoginRequest(BaseModel):
    phone: str
    membership_number: str


class MemberLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    member: MemberResponse


@router.post("/register", status_code=201)
async def register_member(
    data: MemberRegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(
        select(Member).where(
            (Member.phone == data.phone) |
            (Member.nid_number == data.nid_number if data.nid_number else False)
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Phone or NID already registered")

    member = Member(
        member_id=f"MEM{''.join(random.choices(string.digits, k=6))}",
        membership_number=f"MS{''.join(random.choices(string.digits, k=8))}",
        full_name=data.full_name,
        phone=data.phone,
        email=data.email,
        nid_number=data.nid_number,
        date_of_birth=datetime.strptime(data.date_of_birth, "%Y-%m-%d").date() if data.date_of_birth else None,
        gender=data.gender,
        occupation=data.occupation,
        present_address=data.present_address,
        permanent_address=data.permanent_address,
        division=data.division,
        district=data.district,
        upazila=data.upazila,
        monthly_contribution=data.monthly_contribution,
        status=MembershipStatus.PENDING,
    )
    db.add(member)
    await db.flush()
    await db.refresh(member)

    member_card = MemberCard(
        member_id=member.id,
        card_number=f"CARD{''.join(random.choices(string.digits, k=10))}",
    )
    db.add(member_card)
    await db.flush()

    return {
        "message": "Registration submitted for approval",
        "member_id": str(member.id),
        "membership_number": member.membership_number,
    }


@router.post("/{member_id}/documents", response_model=DocumentResponse)
async def upload_document(
    member_id: str,
    document_type: str = Form(...),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    from app.services.storage import upload_file
    content = await file.read()
    file_url = await upload_file(content, file.filename or "document.bin", file.content_type or "application/octet-stream")
    if not file_url:
        raise HTTPException(status_code=500, detail="File upload failed")

    doc = Document(
        member_id=member.id,
        document_type=DocumentType(document_type),
        file_url=file_url,
        file_name=file.filename,
        mime_type=file.content_type,
    )
    db.add(doc)
    await db.flush()
    await db.refresh(doc)
    return doc


@router.get("/{member_id}/documents", response_model=list[DocumentResponse])
async def list_documents(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    result = await db.execute(
        select(Document).where(Document.member_id == member_id).order_by(Document.created_at.desc())
    )
    return result.scalars().all()


@router.post("/{member_id}/documents/{document_id}/verify")
async def verify_document(
    document_id: str,
    data: KYCVerificationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Document).where(Document.id == document_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    doc.status = DocumentStatus(data.status)
    doc.verified_by = current_user.id
    doc.verified_at = datetime.now(timezone.utc)
    if data.rejection_reason:
        doc.rejection_reason = data.rejection_reason
    await db.flush()

    # Auto-approve member if all docs verified
    if data.status == "verified":
        remaining = await db.execute(
            select(func.count(Document.id)).where(
                Document.member_id == doc.member_id,
                Document.status != DocumentStatus.VERIFIED,
            )
        )
        if remaining.scalar() == 0:
            member = await db.execute(select(Member).where(Member.id == doc.member_id))
            member = member.scalar_one_or_none()
            if member and member.status == MembershipStatus.PENDING:
                member.status = MembershipStatus.ACTIVE
                member.approved_by = current_user.id
                member.approved_at = datetime.now(timezone.utc)
                await db.flush()

    return {"message": f"Document {data.status}"}


@router.post("/login", response_model=MemberLoginResponse)
async def member_login(
    data: MemberLoginRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Member).options(
            selectinload(Member.family_members),
            selectinload(Member.member_card),
        ).where(
            Member.phone == data.phone,
            Member.membership_number == data.membership_number,
        )
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=401, detail="Invalid phone or membership number")

    if member.status != MembershipStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="Membership is not active")

    access_token = create_access_token({
        "sub": str(member.id),
        "type": "member",
        "phone": member.phone,
    })

    return MemberLoginResponse(access_token=access_token, member=member)


async def get_current_member(
    credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer()),
    db: AsyncSession = Depends(get_db),
):
    payload = decode_token(credentials.credentials)
    member_id = payload.get("sub")
    token_type = payload.get("type")
    if not member_id or token_type != "member":
        raise HTTPException(status_code=401, detail="Invalid member token")

    result = await db.execute(
        select(Member).options(
            selectinload(Member.family_members),
            selectinload(Member.member_card),
        ).where(Member.id == member_id)
    )
    member = result.scalar_one_or_none()
    if not member or member.status != MembershipStatus.ACTIVE:
        raise HTTPException(status_code=401, detail="Member not found or inactive")

    return member


@router.get("/me", response_model=MemberResponse)
async def get_my_profile(
    current_member: Member = Depends(get_current_member),
):
    return current_member


@router.put("/me", response_model=MemberResponse)
async def update_my_profile(
    data: MemberUpdate,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(current_member, key, val)
    await db.flush()
    await db.refresh(current_member)
    return current_member


@router.get("/me/contributions", response_model=list[MemberContributionResponse])
async def get_my_contributions(
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(MemberContribution)
        .where(MemberContribution.member_id == current_member.id)
        .order_by(MemberContribution.paid_at.desc())
        .limit(20)
    )
    return result.scalars().all()
