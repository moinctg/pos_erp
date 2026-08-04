import asyncio
import random
import string
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.deps import require_permission
from app.core.security import create_access_token, decode_token
from app.core.audit import log_audit
from app.models.member import Member, MemberFamily, MemberContribution, MemberCard, MembershipStatus, MemberPointsLog, MemberCreditLog
from app.models.document import Document, DocumentType, DocumentStatus
from app.models.user import User
from app.models.audit_log import AuditAction
from app.schemas.member import (
    MemberCreate, MemberUpdate, MemberResponse, MemberListResponse,
    MemberFamilyCreate, MemberFamilyResponse,
    MemberContributionCreate, MemberContributionResponse,
    MemberCardData, CardOrderSummary, PurchasePeriodStats,
    MemberDashboardResponse, ReferredMemberResponse, AutoRenewalToggle,
)
from app.models.order import Order, PaymentStatus, PaymentMethod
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


@router.get("/dues")
async def list_member_dues(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    """List all members with outstanding credit dues, including unpaid orders."""
    query = select(Member).where(Member.credit_balance > 0)
    if search:
        query = query.where(
            or_(
                Member.full_name.ilike(f"%{search}%"),
                Member.phone.ilike(f"%{search}%"),
                Member.member_id.ilike(f"%{search}%"),
            )
        )

    total_q = select(func.count(Member.id)).where(Member.credit_balance > 0)
    if search:
        total_q = total_q.where(query.whereclause)
    total = (await db.execute(total_q)).scalar() or 0

    query = query.order_by(Member.credit_balance.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    members = result.scalars().all()

    items = []
    for m in members:
        orders_result = await db.execute(
            select(Order).where(
                Order.member_id == m.id,
                Order.payment_status != PaymentStatus.PAID,
                Order.status != "cancelled",
            ).order_by(Order.created_at.asc())
        )
        orders = orders_result.scalars().all()
        unpaid_orders = []
        total_due = 0.0
        for o in orders:
            due = o.total_amount - (o.paid_amount or 0)
            if due > 0.01:
                total_due += due
                unpaid_orders.append({
                    "id": str(o.id),
                    "order_number": o.order_number,
                    "total_amount": float(o.total_amount),
                    "paid_amount": float(o.paid_amount or 0),
                    "due_amount": float(due),
                    "created_at": str(o.created_at),
                    "payment_status": o.payment_status.value,
                })
        items.append({
            "id": str(m.id),
            "member_id": m.member_id,
            "full_name": m.full_name,
            "phone": m.phone,
            "email": m.email,
            "credit_limit": float(m.credit_limit or 0),
            "credit_balance": float(m.credit_balance or 0),
            "total_due": round(total_due, 2),
            "orders": unpaid_orders,
        })

    return {"items": items, "total": total, "page": page, "size": size}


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
    await db.flush()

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
    result = await db.execute(
        select(Member).options(selectinload(Member.family_members), selectinload(Member.member_card))
        .where(Member.id == member.id)
    )
    return result.scalar_one()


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
    referral_code: str | None = None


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

    # Handle referral code
    referrer = None
    if data.referral_code:
        ref_result = await db.execute(
            select(Member).where(Member.referral_code == data.referral_code)
        )
        referrer = ref_result.scalar_one_or_none()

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
        referral_by=referrer.id if referrer else None,
    )
    db.add(member)
    await db.flush()
    await db.refresh(member)

    if referrer:
        referrer.referred_count = (referrer.referred_count or 0) + 1
        await db.flush()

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


@router.get("/me/dashboard", response_model=MemberDashboardResponse)
async def get_my_dashboard(
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    from datetime import timedelta
    from sqlalchemy import func as sa_func
    from app.models.monthly_obligation import MonthlyObligation, ObligationStatus

    now = datetime.now(timezone.utc)
    week_start = now - timedelta(days=now.weekday())
    month_start = now.replace(day=1)
    year_start = now.replace(month=1, day=1)

    async def period_stats(start_date):
        q = select(
            sa_func.count(Order.id),
            sa_func.coalesce(sa_func.sum(Order.total_amount), 0),
        ).where(
            Order.member_id == current_member.id,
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
        Order.member_id == current_member.id,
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
        .where(Order.member_id == current_member.id)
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

    points_logs_result = await db.execute(
        select(MemberPointsLog)
        .where(MemberPointsLog.member_id == current_member.id)
        .order_by(MemberPointsLog.created_at.desc())
        .limit(10)
    )
    points_logs = [
        {"id": str(l.id), "points": l.points, "type": l.type, "reason": l.reason, "created_at": str(l.created_at)}
        for l in points_logs_result.scalars().all()
    ]

    contributions_result = await db.execute(
        select(MemberContribution)
        .where(MemberContribution.member_id == current_member.id)
        .order_by(MemberContribution.paid_at.desc())
        .limit(10)
    )
    contributions = contributions_result.scalars().all()

    # Check monthly obligation for current month
    obligation_met = None
    try:
        curr_month = now.month
        curr_year = now.year
        ob_q = select(MonthlyObligation).where(
            MonthlyObligation.member_id == current_member.id,
            MonthlyObligation.month == curr_month,
            MonthlyObligation.year == curr_year,
        )
        ob_r = await db.execute(ob_q)
        ob = ob_r.scalar_one_or_none()
        if ob:
            obligation_met = ob.status == ObligationStatus.MET
    except Exception:
        pass

    total_purchases = current_member.total_purchases or 0
    tier = "platinum" if total_purchases >= 500000 \
        else "gold" if total_purchases >= 200000 \
        else "silver" if total_purchases >= 50000 \
        else "bronze"

    credit_used_pct = 0
    if current_member.credit_limit and current_member.credit_limit > 0:
        credit_used_pct = round((current_member.credit_balance or 0) / current_member.credit_limit * 100, 1)

    return MemberDashboardResponse(
        profile=current_member,
        card=current_member.member_card,
        lifetime=lifetime,
        this_week=this_week,
        this_month=this_month,
        this_year=this_year,
        recent_orders=recent,
        points_logs=points_logs,
        contributions=contributions,
        credit_limit=current_member.credit_limit or 0,
        credit_balance=current_member.credit_balance or 0,
        credit_used_pct=credit_used_pct,
        loyalty_points=current_member.loyalty_points or 0,
        total_purchases=total_purchases,
        purchase_count=current_member.purchase_count or 0,
        auto_renewal_enabled=current_member.auto_renewal_enabled or False,
        referral_code=current_member.referral_code,
        referred_count=current_member.referred_count or 0,
        monthly_obligation_met=obligation_met,
        tier=tier,
    )


@router.get("/me/referral-code")
async def get_referral_code(
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    if not current_member.referral_code:
        code = current_member.full_name[:3].upper() + "".join(random.choices(string.digits + string.ascii_uppercase, k=5))
        # Ensure uniqueness
        while True:
            existing = await db.execute(select(Member).where(Member.referral_code == code))
            if not existing.scalar_one_or_none():
                break
            code = current_member.full_name[:3].upper() + "".join(random.choices(string.digits + string.ascii_uppercase, k=5))
        current_member.referral_code = code
        await db.flush()
    return {"referral_code": current_member.referral_code}


@router.get("/me/referrals", response_model=list[ReferredMemberResponse])
async def get_referrals(
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    result = await db.execute(
        select(Member)
        .where(Member.referral_by == current_member.id)
        .order_by(Member.created_at.desc())
    )
    return [
        ReferredMemberResponse(
            id=m.id,
            full_name=m.full_name,
            phone=m.phone,
            status=m.status.value,
            join_date=m.join_date,
            total_purchases=m.total_purchases or 0,
        )
        for m in result.scalars().all()
    ]


@router.put("/me/auto-renewal")
async def toggle_auto_renewal(
    data: AutoRenewalToggle,
    db: AsyncSession = Depends(get_db),
    current_member: Member = Depends(get_current_member),
):
    current_member.auto_renewal_enabled = data.enabled
    await db.flush()
    return {"auto_renewal_enabled": current_member.auto_renewal_enabled}


@router.post("/auto-renew")
async def process_auto_renewals(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    from app.models.monthly_obligation import MonthlyObligation, ObligationStatus

    result = await db.execute(
        select(Member).where(
            Member.auto_renewal_enabled == True,
            Member.status == MembershipStatus.ACTIVE,
        )
    )
    members = result.scalars().all()
    now = datetime.now(timezone.utc)
    renewed = 0
    suspended = 0

    for member in members:
        ob_q = select(MonthlyObligation).where(
            MonthlyObligation.member_id == member.id,
            MonthlyObligation.month == now.month,
            MonthlyObligation.year == now.year,
        )
        ob_r = await db.execute(ob_q)
        ob = ob_r.scalar_one_or_none()

        if ob and ob.status == ObligationStatus.MET:
            renewed += 1
        else:
            # Check last 3 months
            missed = 0
            for i in range(1, 4):
                m = (now.month - i) % 12 or 12
                y = now.year - (1 if now.month - i <= 0 else 0)
                q = select(MonthlyObligation).where(
                    MonthlyObligation.member_id == member.id,
                    MonthlyObligation.month == m,
                    MonthlyObligation.year == y,
                )
                r = await db.execute(q)
                o = r.scalar_one_or_none()
                if not o or o.status != ObligationStatus.MET:
                    missed += 1
            if missed >= 3:
                member.status = MembershipStatus.SUSPENDED
                suspended += 1

    await db.flush()
    return {"processed": len(members), "renewed": renewed, "suspended": suspended}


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


@router.post("/{member_id}/points")
async def add_member_points(
    member_id: str,
    points: int = Query(..., description="Points to add (positive) or remove (negative)"),
    type: str = Query("adjustment", description="Type: bonus, purchase, redemption, adjustment, manual"),
    reason: str = Query("Manual adjustment"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    new_balance = member.loyalty_points + points
    if new_balance < 0:
        raise HTTPException(status_code=400, detail="Insufficient points")

    member.loyalty_points = new_balance

    log = MemberPointsLog(
        member_id=member.id,
        points=points,
        type=type,
        reason=reason,
        created_by=current_user.id,
    )
    db.add(log)
    await db.flush()

    await log_audit(db, AuditAction.UPDATE, "member_points", resource_id=member_id,
                    details={"points": points, "new_balance": new_balance, "reason": reason},
                    user_id=str(current_user.id), username=current_user.username)

    return {"message": f"Points {'added' if points > 0 else 'removed'} successfully", "new_balance": new_balance}


@router.get("/{member_id}/points/logs")
async def get_member_points_logs(
    member_id: str,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    query = select(MemberPointsLog).where(MemberPointsLog.member_id == member_id).order_by(MemberPointsLog.created_at.desc())
    total_q = select(func.count(MemberPointsLog.id)).where(MemberPointsLog.member_id == member_id)
    total = (await db.execute(total_q)).scalar() or 0
    items = (await db.execute(query.offset((page - 1) * size).limit(size))).scalars().all()
    return {
        "items": [{"id": str(l.id), "previous_limit": l.previous_limit, "new_limit": l.new_limit, "reason": l.reason, "created_at": str(l.created_at)} for l in items],
        "total": total, "page": page, "size": size,
    }


@router.get("/{member_id}/dues")
async def get_member_dues(
    member_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    """List a single member's unpaid credit orders and total due."""
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    orders_result = await db.execute(
        select(Order).where(
            Order.member_id == member.id,
            Order.payment_status != PaymentStatus.PAID,
            Order.status != "cancelled",
        ).order_by(Order.created_at.asc())
    )
    orders = orders_result.scalars().all()
    unpaid_orders = []
    total_due = 0.0
    for o in orders:
        due = o.total_amount - (o.paid_amount or 0)
        if due > 0.01:
            total_due += due
            unpaid_orders.append({
                "id": str(o.id),
                "order_number": o.order_number,
                "total_amount": float(o.total_amount),
                "paid_amount": float(o.paid_amount or 0),
                "due_amount": float(due),
                "created_at": str(o.created_at),
                "payment_status": o.payment_status.value,
            })

    return {
        "id": str(member.id),
        "member_id": member.member_id,
        "full_name": member.full_name,
        "phone": member.phone,
        "credit_limit": float(member.credit_limit or 0),
        "credit_balance": float(member.credit_balance or 0),
        "total_due": round(total_due, 2),
        "orders": unpaid_orders,
    }


@router.post("/{member_id}/dues/pay")
async def pay_member_due(
    member_id: str,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    """Record a payment against a member's unpaid credit orders.

    Body: { amount: float, payment_method: str, notes: str }
    Applies the payment to the oldest unpaid order(s) first, updates each
    order's paid_amount/payment_status, and reduces the member's credit_balance.
    """
    amount = float(body.get("amount") or 0)
    payment_method = body.get("payment_method") or "cash"
    notes = body.get("notes") or ""

    if amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero")

    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    orders_result = await db.execute(
        select(Order).where(
            Order.member_id == member.id,
            Order.payment_status != PaymentStatus.PAID,
            Order.status != "cancelled",
        ).order_by(Order.created_at.asc())
    )
    orders = orders_result.scalars().all()

    remaining = amount
    applied = []
    for o in orders:
        if remaining <= 0.01:
            break
        due = o.total_amount - (o.paid_amount or 0)
        if due <= 0.01:
            continue
        pay = min(due, remaining)
        o.paid_amount = (o.paid_amount or 0) + pay
        if o.total_amount - o.paid_amount <= 0.01:
            o.payment_status = PaymentStatus.PAID
        else:
            o.payment_status = PaymentStatus.PARTIALLY_PAID
        remaining = round(remaining - pay, 2)
        applied.append({
            "id": str(o.id),
            "order_number": o.order_number,
            "paid": round(pay, 2),
            "due_after": round(o.total_amount - o.paid_amount, 2),
        })

    if not applied:
        raise HTTPException(status_code=400, detail="Member has no unpaid dues")

    paid_total = amount - remaining
    member.credit_balance = max(0.0, (member.credit_balance or 0) - paid_total)

    log = MemberCreditLog(
        member_id=member.id,
        previous_limit=member.credit_limit,
        new_limit=member.credit_limit,
        previous_balance=(member.credit_balance or 0) + paid_total,
        new_balance=member.credit_balance or 0,
        reason=f"Due payment received via {payment_method}: {paid_total} BDT. {notes}".strip(),
        created_by=current_user.id,
    )
    db.add(log)
    await db.flush()

    await log_audit(db, AuditAction.UPDATE, "member_dues", resource_id=member_id,
                    details={"amount": paid_total, "method": payment_method, "orders": applied, "notes": notes},
                    user_id=str(current_user.id), username=current_user.username)

    return {
        "message": "Due payment recorded",
        "amount_received": paid_total,
        "member_credit_balance": member.credit_balance,
        "orders": applied,
    }


@router.put("/{member_id}/credit")
async def update_member_credit(
    member_id: str,
    credit_limit: float = Query(None, description="New credit limit"),
    reason: str = Query("Manual adjustment"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:write")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    old_limit = member.credit_limit

    if credit_limit is not None:
        member.credit_limit = credit_limit

    log = MemberCreditLog(
        member_id=member.id,
        previous_limit=old_limit,
        new_limit=member.credit_limit,
        previous_balance=member.credit_balance,
        new_balance=member.credit_balance,
        reason=reason,
        created_by=current_user.id,
    )
    db.add(log)
    await db.flush()

    await log_audit(db, AuditAction.UPDATE, "member_credit", resource_id=member_id,
                    details={"old_limit": old_limit, "new_limit": member.credit_limit, "reason": reason},
                    user_id=str(current_user.id), username=current_user.username)

    return {"message": "Credit limit updated", "previous_limit": old_limit, "new_limit": member.credit_limit}


@router.get("/{member_id}/credit/logs")
async def get_member_credit_logs(
    member_id: str,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("member:read")),
):
    result = await db.execute(select(Member).where(Member.id == member_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    query = select(MemberCreditLog).where(MemberCreditLog.member_id == member_id).order_by(MemberCreditLog.created_at.desc())
    total_q = select(func.count(MemberCreditLog.id)).where(MemberCreditLog.member_id == member_id)
    total = (await db.execute(total_q)).scalar() or 0
    items = (await db.execute(query.offset((page - 1) * size).limit(size))).scalars().all()
    return {
        "items": [{"id": str(l.id), "previous_limit": l.previous_limit, "new_limit": l.new_limit, "reason": l.reason, "created_at": str(l.created_at)} for l in items],
        "total": total, "page": page, "size": size,
    }
