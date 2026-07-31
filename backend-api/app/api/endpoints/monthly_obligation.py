from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.member import Member, MembershipStatus
from app.models.monthly_obligation import MonthlyObligation, ObligationStatus
from app.models.order import Order
from app.models.user import User
from app.models.settings import SystemSetting

MIN_PURCHASE_SETTING_KEY = "monthly_minimum_purchase_amount"
DEFAULT_MIN_PURCHASE = 100.0

router = APIRouter(prefix="/members/monthly-obligation", tags=["Monthly Obligation"])


@router.get("/check/{member_id}")
async def check_member_obligation(
    member_id: str,
    year: int = Query(None),
    month: int = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = await db.execute(select(Member).where(Member.id == member_id))
    if not member.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Member not found")

    now = datetime.now(timezone.utc)
    y = year or now.year
    m = month or now.month

    result = await db.execute(
        select(MonthlyObligation).where(
            MonthlyObligation.member_id == member_id,
            MonthlyObligation.year == y,
            MonthlyObligation.month == m,
        )
    )
    obligation = result.scalar_one_or_none()

    if not obligation:
        orders_result = await db.execute(
            select(func.coalesce(func.sum(Order.total_amount), 0))
            .where(
                Order.member_id == member_id,
                func.extract("year", Order.created_at) == y,
                func.extract("month", Order.created_at) == m,
                Order.status != "cancelled",
            )
        )
        total_purchased = float(orders_result.scalar() or 0)
        min_amount = await _get_min_purchase_amount(db)
        status = ObligationStatus.MET if total_purchased >= min_amount else ObligationStatus.PENDING
        obligation = MonthlyObligation(
            member_id=member_id,
            year=y,
            month=m,
            min_purchase_amount=min_amount,
            actual_purchase_amount=total_purchased,
            status=status,
        )
        db.add(obligation)
        await db.flush()
        await db.refresh(obligation)

    return {
        "member_id": member_id,
        "year": y,
        "month": m,
        "min_purchase_amount": obligation.min_purchase_amount,
        "actual_purchase_amount": obligation.actual_purchase_amount,
        "status": obligation.status.value,
        "remaining": max(0, obligation.min_purchase_amount - obligation.actual_purchase_amount),
        "met": obligation.status == ObligationStatus.MET,
    }


@router.get("/report")
async def obligation_report(
    year: int = Query(None),
    month: int = Query(None),
    status: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    y = year or now.year
    m = month or now.month

    await _refresh_obligations(db, y, m)

    query = text("""
        SELECT mo.id, mo.member_id, m.membership_number, m.full_name, m.phone,
               mo.min_purchase_amount, mo.actual_purchase_amount, mo.status::text,
               mo.notes
        FROM monthly_obligations mo
        JOIN members m ON mo.member_id = m.id
        WHERE mo.year = :year AND mo.month = :month
    """)
    params = {"year": y, "month": m}

    if status:
        query = text(str(query) + " AND mo.status = :status")
        params["status"] = status

    query = text(str(query) + " ORDER BY mo.status, m.full_name")
    result = await db.execute(query, params)
    rows = result.fetchall()

    items = []
    for row in rows:
        items.append({
            "id": str(row[0]),
            "member_id": str(row[1]),
            "membership_number": row[2],
            "member_name": row[3],
            "phone": row[4],
            "min_purchase": float(row[5]),
            "actual_purchase": float(row[6]),
            "status": row[7],
            "notes": row[8],
        })

    total = len(items)
    met = sum(1 for i in items if i["status"] == "met")
    missed = sum(1 for i in items if i["status"] == "missed")
    pending = sum(1 for i in items if i["status"] == "pending")

    return {
        "year": y,
        "month": m,
        "total_members": total,
        "met": met,
        "missed": missed,
        "pending": pending,
        "compliance_rate": round(met / total * 100, 1) if total > 0 else 0,
        "items": items,
    }


@router.get("/summary")
async def obligation_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        text("""
            SELECT mo.year, mo.month,
                   COUNT(*) as total,
                   SUM(CASE WHEN mo.status = 'met' THEN 1 ELSE 0 END) as met,
                   SUM(CASE WHEN mo.status = 'missed' THEN 1 ELSE 0 END) as missed,
                   SUM(CASE WHEN mo.status = 'pending' THEN 1 ELSE 0 END) as pending,
                   COALESCE(SUM(mo.actual_purchase_amount), 0) as total_purchase
            FROM monthly_obligations mo
            GROUP BY mo.year, mo.month
            ORDER BY mo.year DESC, mo.month DESC
            LIMIT 12
        """)
    )
    rows = result.fetchall()
    return [
        {
            "year": r[0],
            "month": r[1],
            "total": r[2],
            "met": r[3],
            "missed": r[4],
            "pending": r[5],
            "total_purchase": float(r[6]),
            "compliance_rate": round(r[3] / r[2] * 100, 1) if r[2] > 0 else 0,
        }
        for r in rows
    ]


@router.post("/waive/{obligation_id}")
async def waive_obligation(
    obligation_id: str,
    notes: str = Query(""),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(MonthlyObligation).where(MonthlyObligation.id == obligation_id))
    obligation = result.scalar_one_or_none()
    if not obligation:
        raise HTTPException(status_code=404, detail="Obligation not found")
    obligation.status = ObligationStatus.WAIVED
    obligation.notes = notes or "Waived by admin"
    await db.flush()
    return {"message": "Obligation waived", "member_id": str(obligation.member_id)}


@router.get("/non-compliant")
async def non_compliant_members(
    year: int = Query(None),
    month: int = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    y = year or now.year
    m = month or now.month

    await _refresh_obligations(db, y, m)

    result = await db.execute(
        text("""
            SELECT m.id, m.membership_number, m.full_name, m.phone,
                   m.total_purchases, m.total_contribution, m.status::text
            FROM members m
            WHERE m.status = 'active'
              AND m.id NOT IN (
                  SELECT mo.member_id FROM monthly_obligations mo
                  WHERE mo.year = :year AND mo.month = :month AND mo.status = 'met'
              )
            ORDER BY m.full_name
        """),
        {"year": y, "month": m},
    )
    rows = result.fetchall()
    return [
        {
            "member_id": str(r[0]),
            "membership_number": r[1],
            "name": r[2],
            "phone": r[3],
            "total_purchases": float(r[4]),
            "total_contribution": float(r[5]),
            "status": r[6],
        }
        for r in rows
    ]


@router.post("/set-minimum")
async def set_minimum_purchase(
    min_amount: float = Query(..., ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(SystemSetting).where(SystemSetting.key == MIN_PURCHASE_SETTING_KEY)
    )
    setting = result.scalar_one_or_none()
    if setting:
        setting.value = str(min_amount)
    else:
        setting = SystemSetting(
            key=MIN_PURCHASE_SETTING_KEY,
            value=str(min_amount),
            value_type="float",
            group="members",
            label="Monthly Minimum Purchase Amount",
            description="Minimum purchase amount a member must make per month to stay compliant",
        )
        db.add(setting)

    result = await db.execute(select(MonthlyObligation))
    obligations = result.scalars().all()
    for ob in obligations:
        ob.min_purchase_amount = min_amount
    await db.flush()
    return {"message": f"Minimum purchase amount set to {min_amount} for all records"}


async def _get_min_purchase_amount(db: AsyncSession) -> float:
    result = await db.execute(
        select(SystemSetting).where(SystemSetting.key == MIN_PURCHASE_SETTING_KEY)
    )
    setting = result.scalar_one_or_none()
    if setting and setting.value:
        try:
            return float(setting.value)
        except (ValueError, TypeError):
            return DEFAULT_MIN_PURCHASE
    return DEFAULT_MIN_PURCHASE


async def _refresh_obligations(db: AsyncSession, year: int, month: int):
    min_amount = await _get_min_purchase_amount(db)

    result = await db.execute(
        select(Member).where(Member.status == MembershipStatus.ACTIVE)
    )
    members = result.scalars().all()

    for member in members:
        existing = await db.execute(
            select(MonthlyObligation).where(
                MonthlyObligation.member_id == member.id,
                MonthlyObligation.year == year,
                MonthlyObligation.month == month,
            )
        )
        if existing.scalar_one_or_none():
            continue

        orders_result = await db.execute(
            select(func.coalesce(func.sum(Order.total_amount), 0))
            .where(
                Order.member_id == member.id,
                func.extract("year", Order.created_at) == year,
                func.extract("month", Order.created_at) == month,
                Order.status != "cancelled",
            )
        )
        total_purchased = float(orders_result.scalar() or 0)
        status = ObligationStatus.MET if total_purchased >= min_amount else ObligationStatus.MISSED

        obligation = MonthlyObligation(
            member_id=member.id,
            year=year,
            month=month,
            min_purchase_amount=min_amount,
            actual_purchase_amount=total_purchased,
            status=status,
        )
        db.add(obligation)

    await db.flush()
