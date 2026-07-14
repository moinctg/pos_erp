import json
import logging
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.core.deps import get_current_user, require_permission
from app.models.payment import PaymentTransaction, PaymentGateway, TransactionStatus
from app.models.order import Order, PaymentMethod, PaymentStatus
from app.models.user import User
from app.services.payment_gateway import SSLCommerzGateway, bKashGateway, NagadGateway, RocketGateway

logger = logging.getLogger("pos_erp.payments")
router = APIRouter(prefix="/payments", tags=["Payments"])


class InitiatePaymentRequest(BaseModel):
    order_id: str
    gateway: str


def generate_trx_id() -> str:
    import random, string
    return "TXN" + datetime.now().strftime("%y%m%d%H%M%S") + "".join(random.choices(string.digits, k=4))


@router.post("/initiate")
async def initiate_payment(
    data: InitiatePaymentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Order).where(Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.payment_status == PaymentStatus.PAID:
        raise HTTPException(status_code=400, detail="Order already paid")

    gateway = PaymentGateway(data.gateway)
    trx_id = generate_trx_id()

    transaction = PaymentTransaction(
        order_id=order.id,
        member_id=order.member_id,
        gateway=gateway,
        transaction_id=trx_id,
        amount=order.total_amount,
    )
    db.add(transaction)
    await db.flush()

    if gateway == PaymentGateway.SSL_COMMERZ:
        gw = SSLCommerzGateway()
        success_url = f"{settings.API_BASE_URL}/api/v1/payments/success?trx_id={trx_id}"
        fail_url = f"{settings.API_BASE_URL}/api/v1/payments/fail?trx_id={trx_id}"
        cancel_url = f"{settings.PAYMENT_BASE_URL}/payment/cancel"
        ipn_url = settings.SSLCOMMERZ_IPN_URL
        result = await gw.initiate_payment(
            transaction_id=trx_id,
            amount=order.total_amount,
            currency="BDT",
            customer_name=order.customer_name or "Customer",
            customer_phone=order.customer_phone or "01700000000",
            customer_email="",
            success_url=success_url,
            fail_url=fail_url,
            cancel_url=cancel_url,
            ipn_url=ipn_url,
        )
        transaction.gateway_response = json.dumps(result)
        await db.flush()

        if result.get("status") == "FAILED":
            transaction.status = TransactionStatus.FAILED
            transaction.error_message = result.get("failedreason", "")
            await db.flush()
            raise HTTPException(status_code=400, detail=result.get("failedreason", "Payment initiation failed"))

        gateway_page_url = result.get("GatewayPageURL")
        return {"gateway_page_url": gateway_page_url, "transaction_id": trx_id}

    elif gateway == PaymentGateway.BKASH:
        gw = bKashGateway()
        result = await gw.initiate_payment(trx_id, order.total_amount)
        transaction.gateway_response = json.dumps(result)
        await db.flush()
        return {"gateway_response": result, "transaction_id": trx_id}

    elif gateway == PaymentGateway.NAGAD:
        gw = NagadGateway()
        result = await gw.initiate_payment(trx_id, order.total_amount, order.customer_phone or "")
        transaction.gateway_response = json.dumps(result)
        await db.flush()
        return {"gateway_response": result, "transaction_id": trx_id}

    elif gateway == PaymentGateway.ROCKET:
        gw = RocketGateway()
        result = await gw.initiate_payment(trx_id, order.total_amount, order.customer_phone or "")
        transaction.gateway_response = json.dumps(result)
        await db.flush()
        return {"gateway_response": result, "transaction_id": trx_id}

    raise HTTPException(status_code=400, detail="Invalid gateway")


@router.get("/success")
async def payment_success(
    trx_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(PaymentTransaction).where(PaymentTransaction.transaction_id == trx_id)
    )
    transaction = result.scalar_one_or_none()
    if transaction:
        transaction.status = TransactionStatus.SUCCESS
        order = await db.execute(select(Order).where(Order.id == transaction.order_id))
        order = order.scalar_one_or_none()
        if order:
            order.payment_status = PaymentStatus.PAID
            order.paid_amount = transaction.amount
        await db.flush()
    return RedirectResponse(url=f"{settings.PAYMENT_BASE_URL}/orders?payment=success")


@router.get("/fail")
async def payment_fail(
    trx_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(PaymentTransaction).where(PaymentTransaction.transaction_id == trx_id)
    )
    transaction = result.scalar_one_or_none()
    if transaction:
        transaction.status = TransactionStatus.FAILED
        await db.flush()
    return RedirectResponse(url=f"{settings.PAYMENT_BASE_URL}/checkout?payment=failed")


@router.post("/ipn")
async def payment_ipn(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    form_data = await request.form()
    data = dict(form_data)
    trx_id = data.get("tran_id", "")

    gw = SSLCommerzGateway()
    if not gw.validate_ipn(data):
        logger.warning(f"Invalid IPN hash for transaction {trx_id}")
        return {"status": "INVALID_IPN"}

    result = await db.execute(
        select(PaymentTransaction).where(PaymentTransaction.transaction_id == trx_id)
    )
    transaction = result.scalar_one_or_none()
    if not transaction:
        return {"status": "NOT_FOUND"}

    transaction.ipn_response = json.dumps(data)
    transaction.gateway_transaction_id = data.get("bank_tran_id")
    transaction.card_type = data.get("card_type")
    transaction.card_number = data.get("card_no")
    transaction.bank_tran_id = data.get("bank_tran_id")
    transaction.risk_level = int(data.get("risk_level", 0)) if data.get("risk_level") else None

    status = data.get("status", "")
    if status == "VALID":
        transaction.status = TransactionStatus.SUCCESS
        order = await db.execute(select(Order).where(Order.id == transaction.order_id))
        order = order.scalar_one_or_none()
        if order:
            order.payment_status = PaymentStatus.PAID
            order.paid_amount = transaction.amount
    elif status == "FAILED":
        transaction.status = TransactionStatus.FAILED
        transaction.error_message = data.get("error", "")
    else:
        transaction.status = TransactionStatus.PENDING

    await db.flush()
    return {"status": "PROCESSED"}


@router.get("/sslcommerz/status")
async def sslcommerz_status():
    """Report SSLCommerz configuration for testing/verification."""
    from app.services.payment_gateway import SSLCommerzGateway
    gw = SSLCommerzGateway()
    configured = bool(gw.store_id and gw.store_passwd)
    return {
        "gateway": "ssl_commerz",
        "configured": configured,
        "mode": "live" if gw.is_live else "sandbox",
        "base_url": gw.base_url,
        "note": (
            "Ready. Use POST /payments/initiate with gateway='ssl_commerz' to start a payment."
            if configured else
            "Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD in .env to enable."
        ),
    }


@router.get("/gateways")
async def list_gateways():
    return {
        "gateways": [
            {"id": "ssl_commerz", "name": "SSL Commerz", "methods": ["bkash", "nagad", "rocket", "visa", "mastercard"]},
            {"id": "bkash", "name": "bKash", "methods": ["bkash"]},
            {"id": "nagad", "name": "Nagad", "methods": ["nagad"]},
            {"id": "rocket", "name": "Rocket", "methods": ["rocket"]},
        ]
    }


@router.get("/transactions")
async def list_transactions(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("report:*")),
):
    from sqlalchemy import func
    total = await db.execute(select(func.count(PaymentTransaction.id)))
    result = await db.execute(
        select(PaymentTransaction)
        .order_by(PaymentTransaction.created_at.desc())
        .offset((page - 1) * size).limit(size)
    )
    return {"items": result.scalars().all(), "total": total.scalar(), "page": page, "size": size}
