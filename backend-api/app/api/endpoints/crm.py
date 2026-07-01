from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timezone, date, timedelta

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.notification import Notification, NotificationStatus, Campaign, NotificationType, CampaignStatus
from app.models.member import Member, MembershipStatus, MemberContribution
from app.models.order import Order, OrderItem
from app.models.monthly_obligation import MonthlyObligation, ObligationStatus
from app.models.loyalty import LoyaltyTransaction
from app.models.user import User
from app.schemas.crm import (
    CampaignCreate, CampaignUpdate, CampaignResponse,
    NotificationCreate, NotificationResponse,
    MemberSegmentResponse,
)
from app.services.notification_service import send_notification, send_campaign

router = APIRouter(prefix="/crm", tags=["CRM"])


@router.get("/segments", response_model=MemberSegmentResponse)
async def get_member_segments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total = await db.execute(select(func.count(Member.id)))
    active = await db.execute(select(func.count(Member.id)).where(Member.status == MembershipStatus.ACTIVE))
    pending = await db.execute(select(func.count(Member.id)).where(Member.status == MembershipStatus.PENDING))
    suspended = await db.execute(select(func.count(Member.id)).where(Member.status == MembershipStatus.SUSPENDED))

    month_start = datetime.combine(date.today().replace(day=1), datetime.min.time()).replace(tzinfo=timezone.utc)
    new_this_month = await db.execute(
        select(func.count(Member.id)).where(Member.created_at >= month_start)
    )

    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    inactive_count = await db.execute(
        text("""
            SELECT COUNT(*) FROM members m
            WHERE m.status = 'active'
            AND m.id NOT IN (
                SELECT DISTINCT o.member_id FROM orders o
                WHERE o.created_at >= :since AND o.member_id IS NOT NULL
            )
        """),
        {"since": thirty_days_ago},
    )
    inactive_30d = inactive_count.scalar()

    return MemberSegmentResponse(
        total_members=total.scalar(),
        active=active.scalar(),
        pending=pending.scalar(),
        suspended=suspended.scalar(),
        new_this_month=new_this_month.scalar(),
        birthday_this_month=0,
        high_value=0,
        inactive_30d=inactive_30d,
    )


@router.get("/campaigns", response_model=list[CampaignResponse])
async def list_campaigns(
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Campaign).order_by(Campaign.created_at.desc())
    if status:
        query = query.where(Campaign.status == status)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/campaigns", response_model=CampaignResponse, status_code=201)
async def create_campaign(
    data: CampaignCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = Campaign(
        name=data.name,
        type=NotificationType(data.type),
        subject=data.subject,
        message=data.message,
        target_audience=data.target_audience,
        created_by=current_user.id,
    )
    if data.scheduled_at:
        campaign.scheduled_at = datetime.fromisoformat(data.scheduled_at)
        campaign.status = CampaignStatus.SCHEDULED

    db.add(campaign)
    await db.flush()
    await db.refresh(campaign)
    return campaign


@router.put("/campaigns/{campaign_id}", response_model=CampaignResponse)
async def update_campaign(
    campaign_id: str,
    data: CampaignUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Campaign).where(Campaign.id == campaign_id))
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        if key == "scheduled_at" and val:
            val = datetime.fromisoformat(val)
        setattr(campaign, key, val)

    await db.flush()
    await db.refresh(campaign)
    return campaign


@router.post("/campaigns/{campaign_id}/send")
async def send_campaign_endpoint(
    campaign_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Campaign).where(Campaign.id == campaign_id))
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    if campaign.status == CampaignStatus.SENT:
        raise HTTPException(status_code=400, detail="Campaign already sent")

    campaign.status = CampaignStatus.SENDING
    await db.flush()

    members = await db.execute(
        select(Member).where(Member.status == MembershipStatus.ACTIVE)
    )
    member_list = members.scalars().all()

    if campaign.target_audience == "new":
        month_start = datetime.combine(date.today().replace(day=1), datetime.min.time()).replace(tzinfo=timezone.utc)
        recipients = [m for m in member_list if m.created_at >= month_start]
    else:
        recipients = member_list

    background_tasks.add_task(_send_campaign_bg, campaign, recipients)

    return {
        "message": f"Campaign sending to {len(recipients)} recipients",
        "recipient_count": len(recipients),
    }


async def _send_campaign_bg(campaign: Campaign, recipients: list):
    from app.core.database import async_session_factory
    from app.models.notification import CampaignStatus
    async with async_session_factory() as db:
        try:
            result = await send_campaign(campaign, recipients, db)
            campaign.status = CampaignStatus.SENT
            await db.commit()
        except Exception:
            await db.rollback()
            async with async_session_factory() as db2:
                c = await db2.execute(select(Campaign).where(Campaign.id == campaign.id))
                c = c.scalar_one_or_none()
                if c:
                    c.status = CampaignStatus.CANCELLED
                    await db2.commit()


@router.delete("/campaigns/{campaign_id}")
async def delete_campaign(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Campaign).where(Campaign.id == campaign_id))
    campaign = result.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    await db.delete(campaign)
    await db.flush()
    return {"message": "Campaign deleted"}


@router.get("/notifications", response_model=list[NotificationResponse])
async def list_notifications(
    limit: int = Query(50, ge=1, le=200),
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Notification).order_by(Notification.created_at.desc()).limit(limit)
    if status:
        query = query.where(Notification.status == status)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
async def send_notification_endpoint(
    data: NotificationCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notification = Notification(**data.model_dump())
    db.add(notification)
    await db.flush()
    await db.refresh(notification)

    background_tasks.add_task(_send_single_notification_bg, notification)

    return notification


async def _send_single_notification_bg(notification: Notification):
    from app.core.database import async_session_factory
    async with async_session_factory() as db:
        try:
            await send_notification(notification, db)
            await db.commit()
        except Exception as e:
            await db.rollback()


@router.get("/birthdays")
async def upcoming_birthdays(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()
    result = await db.execute(
        text("""
            SELECT id, full_name, phone, date_of_birth
            FROM members
            WHERE status = 'active'
              AND date_of_birth IS NOT NULL
              AND EXTRACT(MONTH FROM date_of_birth) = :month
            ORDER BY EXTRACT(DAY FROM date_of_birth)
        """),
        {"month": today.month},
    )
    rows = result.fetchall()
    return [
        {
            "member_id": str(r[0]),
            "name": r[1],
            "phone": r[2],
            "date_of_birth": str(r[3]),
            "day": r[3].day if r[3] else None,
        }
        for r in rows
    ]


@router.get("/renewals")
async def renewal_reminders(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    three_months_ago = datetime.now(timezone.utc) - timedelta(days=90)
    result = await db.execute(
        text("""
            SELECT m.id, m.full_name, m.phone,
                   MAX(mc.paid_at) as last_contribution,
                   COUNT(mc.id) as total_contributions
            FROM members m
            LEFT JOIN member_contributions mc ON m.id = mc.member_id
            WHERE m.status = 'active'
            GROUP BY m.id, m.full_name, m.phone
            HAVING MAX(mc.paid_at) IS NULL OR MAX(mc.paid_at) < :since
            ORDER BY last_contribution ASC NULLS FIRST
            LIMIT 20
        """),
        {"since": three_months_ago},
    )
    rows = result.fetchall()
    return [
        {
            "member_id": str(r[0]),
            "name": r[1],
            "phone": r[2],
            "last_contribution": str(r[3]) if r[3] else None,
            "days_overdue": (datetime.now(timezone.utc) - r[3]).days if r[3] else 999,
        }
        for r in rows
    ]


@router.get("/ltv")
async def member_lifetime_value(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            SELECT m.id, m.full_name, m.membership_number, m.phone,
                   m.total_purchases, m.purchase_count,
                   COALESCE(m.total_purchases / NULLIF(m.purchase_count, 0), 0) as avg_order_value,
                   m.total_contribution, m.loyalty_points,
                   CASE
                       WHEN m.purchase_count = 0 THEN 0
                       WHEN m.purchase_count <= 5 THEN 'low'
                       WHEN m.purchase_count <= 20 THEN 'medium'
                       ELSE 'high'
                   END as engagement,
                   (m.total_purchases + m.total_contribution * 12) as estimated_ltv
            FROM members m
            WHERE m.status = 'active'
            ORDER BY estimated_ltv DESC
            LIMIT 100
        """)
    )
    rows = result.fetchall()
    return [
        {
            "member_id": str(r[0]),
            "name": r[1],
            "membership_number": r[2],
            "phone": r[3],
            "total_purchases": float(r[4]),
            "purchase_count": r[5],
            "avg_order_value": float(r[6]),
            "total_contribution": float(r[7]),
            "loyalty_points": r[8],
            "engagement": r[9],
            "estimated_ltv": float(r[10]),
            "tier": "platinum" if float(r[10]) >= 500000 else "gold" if float(r[10]) >= 200000 else "silver" if float(r[10]) >= 50000 else "bronze",
        }
        for r in rows
    ]


@router.get("/churn-risk")
async def churn_risk_analysis(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ninety_days_ago = datetime.now(timezone.utc) - timedelta(days=90)
    result = await db.execute(
        text("""
            WITH member_stats AS (
                SELECT m.id, m.full_name, m.membership_number, m.phone, m.email,
                       m.total_purchases, m.purchase_count,
                       MAX(o.created_at) as last_order_date,
                       COUNT(o.id) filter (where o.created_at >= :ninety) as recent_orders,
                       COALESCE(SUM(o.total_amount) filter (where o.created_at >= :ninety), 0) as recent_spend,
                       COALESCE(mo.status, 'missed') as last_month_status
                FROM members m
                LEFT JOIN orders o ON m.id = o.member_id AND o.status != 'cancelled'
                LEFT JOIN LATERAL (
                    SELECT status FROM monthly_obligations
                    WHERE member_id = m.id
                    ORDER BY year DESC, month DESC
                    LIMIT 1
                ) mo ON TRUE
                WHERE m.status = 'active'
                GROUP BY m.id, m.full_name, m.membership_number, m.phone, m.email,
                         m.total_purchases, m.purchase_count, mo.status
            )
            SELECT *,
                   CASE
                       WHEN last_order_date IS NULL THEN 0.9
                       WHEN recent_orders = 0 THEN 0.7
                       WHEN recent_orders = 1 THEN 0.4
                       WHEN last_month_status = 'missed' THEN 0.3
                       ELSE 0.1
                   END as risk_score
            FROM member_stats
            ORDER BY risk_score DESC
            LIMIT 50
        """),
        {"ninety": ninety_days_ago},
    )
    rows = result.fetchall()
    return [
        {
            "member_id": str(r[0]),
            "name": r[1],
            "membership_number": r[2],
            "phone": r[3],
            "email": r[4],
            "total_purchases": float(r[5]),
            "purchase_count": r[6],
            "last_order_date": str(r[7]) if r[7] else None,
            "recent_orders_90d": r[8],
            "recent_spend_90d": float(r[9]),
            "last_month_obligation": r[10],
            "risk_score": float(r[11]),
            "risk_level": "critical" if float(r[11]) >= 0.7 else "high" if float(r[11]) >= 0.4 else "medium" if float(r[11]) >= 0.2 else "low",
        }
        for r in rows
    ]


@router.get("/segments/advanced")
async def advanced_segmentation(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            WITH rfm AS (
                SELECT m.id, m.full_name, m.membership_number, m.phone,
                       m.total_purchases, m.purchase_count, m.loyalty_points,
                       MAX(o.created_at) as last_order,
                       COUNT(o.id) as frequency,
                       COALESCE(SUM(o.total_amount), 0) as monetary
                FROM members m
                LEFT JOIN orders o ON m.id = o.member_id AND o.status != 'cancelled'
                WHERE m.status = 'active'
                GROUP BY m.id, m.full_name, m.membership_number, m.phone,
                         m.total_purchases, m.purchase_count, m.loyalty_points
            )
            SELECT *,
                   NTILE(4) OVER (ORDER BY last_order DESC NULLS LAST) as r_score,
                   NTILE(4) OVER (ORDER BY frequency DESC) as f_score,
                   NTILE(4) OVER (ORDER BY monetary DESC) as m_score
            FROM rfm
            ORDER BY monetary DESC
        """)
    )
    rows = result.fetchall()
    segments = {"champions": [], "loyal": [], "potential": [], "at_risk": [], "new": [], "lost": []}
    for r in rows:
        r_score = r[10]
        f_score = r[11]
        m_score = r[12]
        member = {
            "member_id": str(r[0]),
            "name": r[1],
            "membership_number": r[2],
            "phone": r[3],
            "total_purchases": float(r[4]),
            "purchase_count": r[5],
            "loyalty_points": r[6],
            "last_order": str(r[7]) if r[7] else None,
            "frequency": r[8],
            "monetary": float(r[9]),
            "r_score": r_score,
            "f_score": f_score,
            "m_score": m_score,
        }
        if r_score >= 3 and f_score >= 3 and m_score >= 3:
            segments["champions"].append(member)
        elif f_score >= 2 and m_score >= 2:
            segments["loyal"].append(member)
        elif r_score >= 2 and f_score <= 2:
            segments["potential"].append(member)
        elif r_score <= 2 and f_score >= 2:
            segments["at_risk"].append(member)
        elif r_score >= 3 and f_score <= 2:
            segments["new"].append(member)
        else:
            segments["lost"].append(member)

    return {k: {"count": len(v), "members": v[:20]} for k, v in segments.items()}


@router.get("/auto-responders")
async def auto_responder_triggers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.trigger import DripCampaign
    result = await db.execute(select(DripCampaign).order_by(DripCampaign.created_at.desc()))
    drips = result.scalars().all()
    return [
        {
            "id": str(d.id),
            "name": d.name,
            "trigger_event": d.trigger_event.value,
            "delay_hours": d.delay_hours,
            "notification_type": d.notification_type,
            "message_template": d.message_template[:100] + "..." if len(d.message_template) > 100 else d.message_template,
        }
        for d in drips
    ]
