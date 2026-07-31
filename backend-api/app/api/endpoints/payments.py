import json
import logging
import random
import string
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Query
from fastapi.responses import RedirectResponse, HTMLResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.core.deps import get_current_user, require_permission
from app.models.payment import PaymentTransaction, PaymentGateway, TransactionStatus
from app.models.order import Order, OrderItem, PaymentMethod, PaymentStatus
from app.models.user import User
from app.models.company import Company
from app.services.payment_gateway import SSLCommerzGateway, bKashGateway, NagadGateway, RocketGateway

logger = logging.getLogger("pos_erp.payments")
router = APIRouter(prefix="/payments", tags=["Payments"])


class InitiatePaymentRequest(BaseModel):
    order_id: str
    gateway: str


class FakeSimulateRequest(BaseModel):
    order_id: str
    gateway: str


class BanglaQRInitiateRequest(BaseModel):
    order_id: str
    gateway: str = "bangla_qr"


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

    # POS orders are created as paid; for gateway testing we still allow a
    # PaymentTransaction to be recorded against the order (e.g. simulate).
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


@router.post("/bangla-qr/initiate")
async def initiate_bangla_qr_payment(
    data: BanglaQRInitiateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Initiate a Bangla QR payment via SSLCommerz.
    
    Returns a payment URL where the QR code is displayed.
    Customer scans the QR with bKash, Nagad, Rocket, Upay, CellFin, or bank apps.
    """
    result = await db.execute(select(Order).where(Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # POS orders are created as paid; for gateway testing we still allow a
    # PaymentTransaction to be recorded against the order (e.g. simulate).
    trx_id = generate_trx_id()

    transaction = PaymentTransaction(
        order_id=order.id,
        member_id=order.member_id,
        gateway=PaymentGateway.BANGLA_QR,
        transaction_id=trx_id,
        amount=order.total_amount,
    )
    db.add(transaction)
    await db.flush()

    gw = SSLCommerzGateway()
    success_url = f"{settings.API_BASE_URL}/api/v1/payments/success?trx_id={trx_id}"
    fail_url = f"{settings.API_BASE_URL}/api/v1/payments/fail?trx_id={trx_id}"
    cancel_url = f"{settings.PAYMENT_BASE_URL}/payment/cancel"
    ipn_url = settings.SSLCOMMERZ_IPN_URL

    result = await gw.initiate_bangla_qr(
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
        product_name=f"Order {order.order_number}",
    )
    transaction.gateway_response = json.dumps(result)
    await db.flush()

    if result.get("status") == "FAILED":
        transaction.status = TransactionStatus.FAILED
        transaction.error_message = result.get("failedreason", "")
        await db.flush()
        raise HTTPException(status_code=400, detail=result.get("failedreason", "Bangla QR payment initiation failed"))

    gateway_page_url = result.get("GatewayPageURL")
    
    return {
        "gateway_page_url": gateway_page_url,
        "transaction_id": trx_id,
        "order_id": str(order.id),
        "amount": order.total_amount,
        "status": "INITIATED",
        "message": "Scan the QR code with bKash, Nagad, Rocket, Upay, or any bank app",
    }


@router.get("/bangla-qr/status/{trx_id}")
async def bangla_qr_payment_status(
    trx_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Check the status of a Bangla QR payment.
    
    Frontend polls this endpoint every 3-5 seconds to check if payment completed.
    """
    result = await db.execute(
        select(PaymentTransaction).where(PaymentTransaction.transaction_id == trx_id)
    )
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    # Also validate with gateway if still pending
    if transaction.status == TransactionStatus.INITIATED or transaction.status == TransactionStatus.PENDING:
        gw = SSLCommerzGateway()
        validation = await gw.validate_transaction(trx_id)
        
        if validation.get("status") == "VALID":
            transaction.status = TransactionStatus.SUCCESS
            transaction.gateway_transaction_id = validation.get("bank_tran_id")
            order = await db.execute(select(Order).where(Order.id == transaction.order_id))
            order = order.scalar_one_or_none()
            if order:
                order.payment_status = PaymentStatus.PAID
                order.paid_amount = transaction.amount
            await db.flush()
        elif validation.get("status") == "FAILED":
            transaction.status = TransactionStatus.FAILED
            transaction.error_message = validation.get("error", "Payment failed")
            await db.flush()

    status_map = {
        TransactionStatus.SUCCESS: "SUCCESS",
        TransactionStatus.FAILED: "FAILED",
        TransactionStatus.CANCELLED: "CANCELLED",
        TransactionStatus.PENDING: "PENDING",
        TransactionStatus.INITIATED: "PENDING",
    }

    return {
        "transaction_id": trx_id,
        "status": status_map.get(transaction.status, "PENDING"),
        "amount": transaction.amount,
        "gateway_transaction_id": transaction.gateway_transaction_id,
        "error_message": transaction.error_message,
    }


@router.get("/status/{trx_id}")
async def payment_status(
    trx_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Generic payment status endpoint for all gateways."""
    result = await db.execute(
        select(PaymentTransaction).where(PaymentTransaction.transaction_id == trx_id)
    )
    transaction = result.scalar_one_or_none()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    # Validate with gateway if still pending
    if transaction.status in (TransactionStatus.INITIATED, TransactionStatus.PENDING):
        if transaction.gateway == PaymentGateway.SSL_COMMERZ or transaction.gateway == PaymentGateway.BANGLA_QR:
            gw = SSLCommerzGateway()
            validation = await gw.validate_transaction(trx_id)
            
            if validation.get("status") == "VALID":
                transaction.status = TransactionStatus.SUCCESS
                transaction.gateway_transaction_id = validation.get("bank_tran_id")
                order = await db.execute(select(Order).where(Order.id == transaction.order_id))
                order = order.scalar_one_or_none()
                if order:
                    order.payment_status = PaymentStatus.PAID
                    order.paid_amount = transaction.amount
                await db.flush()
            elif validation.get("status") == "FAILED":
                transaction.status = TransactionStatus.FAILED
                await db.flush()

    status_map = {
        TransactionStatus.SUCCESS: "SUCCESS",
        TransactionStatus.FAILED: "FAILED",
        TransactionStatus.CANCELLED: "CANCELLED",
        TransactionStatus.PENDING: "PENDING",
        TransactionStatus.INITIATED: "PENDING",
    }

    return {
        "transaction_id": trx_id,
        "status": status_map.get(transaction.status, "PENDING"),
        "amount": transaction.amount,
        "gateway": transaction.gateway.value if transaction.gateway else None,
        "gateway_transaction_id": transaction.gateway_transaction_id,
    }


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
            {"id": "bangla_qr", "name": "Bangla QR", "methods": ["bkash", "nagad", "rocket", "upay", "cellfin", "bank"]},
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


@router.post("/fake-simulate")
async def fake_simulate_payment(
    data: FakeSimulateRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Order).where(Order.id == data.order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    gateway_map = {
        "ssl_commerz": PaymentGateway.SSL_COMMERZ,
        "bkash": PaymentGateway.BKASH,
        "nagad": PaymentGateway.NAGAD,
        "rocket": PaymentGateway.ROCKET,
        "bangla_qr": PaymentGateway.BANGLA_QR,
    }
    gateway = gateway_map.get(data.gateway)
    if not gateway:
        raise HTTPException(status_code=400, detail=f"Invalid gateway: {data.gateway}")

    # For testing: allow re-simulation. If a success transaction already exists,
    # just return it as SUCCESS instead of erroring on already-paid orders.
    existing = await db.execute(
        select(PaymentTransaction).where(
            PaymentTransaction.order_id == order.id,
            PaymentTransaction.gateway == gateway,
            PaymentTransaction.status == TransactionStatus.SUCCESS,
        ).limit(1)
    )
    existing_trx = existing.scalar_one_or_none()
    if existing_trx:
        return {
            "status": "SUCCESS",
            "transaction_id": existing_trx.transaction_id,
            "order_id": str(order.id),
            "amount": order.total_amount,
            "gateway": data.gateway,
            "note": "Already paid (existing success transaction)",
        }

    trx_id = generate_trx_id()

    transaction = PaymentTransaction(
        order_id=order.id,
        member_id=order.member_id,
        gateway=gateway,
        transaction_id=trx_id,
        gateway_transaction_id="FAKE-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=12)),
        amount=order.total_amount,
        status=TransactionStatus.SUCCESS,
        gateway_response=json.dumps({"mode": "fake", "status": "SUCCESS", "gateway": data.gateway}),
    )
    db.add(transaction)

    order.payment_status = PaymentStatus.PAID
    order.paid_amount = order.total_amount

    await db.flush()

    try:
        from app.services.notification_service import send_notification
        from app.models.notification import Notification, NotificationType
        from app.services.templates import payment_success as payment_success_template

        if order.customer_phone:
            gw_name = {"ssl_commerz": "SSL Commerz", "bkash": "bKash", "nagad": "Nagad", "rocket": "Rocket", "bangla_qr": "Bangla QR"}.get(data.gateway, data.gateway)
            msg = payment_success_template(
                name=order.customer_name or "Customer",
                order_number=order.order_number,
                amount=order.total_amount,
                payment_method=gw_name,
            )
            notif = Notification(
                recipient=order.customer_phone,
                type=NotificationType.SMS,
                subject="Payment Confirmation",
                message=msg,
            )
            db.add(notif)
            await db.flush()
            await send_notification(notif, db)
    except Exception as e:
        logger.warning(f"Failed to send payment SMS: {e}")

    return {
        "status": "SUCCESS",
        "transaction_id": trx_id,
        "order_id": str(order.id),
        "amount": order.total_amount,
        "gateway": data.gateway,
    }


async def _generate_invoice_data(order: Order, db: AsyncSession) -> dict:
    items_result = await db.execute(
        select(OrderItem).where(OrderItem.order_id == order.id)
    )
    items = items_result.scalars().all()

    company_result = await db.execute(select(Company).where(Company.is_active == True).limit(1))
    company = company_result.scalar_one_or_none()

    payment_label = {
        PaymentMethod.CASH: "Cash",
        PaymentMethod.MOBILE_BANKING: "Mobile Banking",
        PaymentMethod.CARD: "Card",
        PaymentMethod.MEMBER_CREDIT: "Member Credit",
    }.get(order.payment_method, str(order.payment_method.value))

    return {
        "invoice_number": f"INV-{order.order_number}",
        "order_number": order.order_number,
        "date": order.created_at.strftime("%d %b %Y %I:%M %p") if order.created_at else "",
        "customer_name": order.customer_name or "Guest",
        "customer_phone": order.customer_phone or "",
        "customer_address": order.customer_address or "",
        "payment_method": payment_label,
        "payment_status": order.payment_status.value if order.payment_status else "pending",
        "items": [
            {
                "name": item.product_name,
                "sku": item.sku,
                "quantity": item.quantity,
                "unit_price": float(item.unit_price),
                "total": float(item.total_price),
            }
            for item in items
        ],
        "subtotal": float(order.subtotal or 0),
        "delivery_charge": float(order.delivery_charge or 0),
        "discount": float(order.discount_amount or 0),
        "total": float(order.total_amount or 0),
        "paid_amount": float(order.paid_amount or 0),
        "company": {
            "name": company.name if company else "",
            "name_bn": company.name_bn if company else "",
            "address": company.address if company else "",
            "phone": company.phone if company else "",
            "logo_url": company.logo_url if company else "",
        } if company else None,
    }


def _render_invoice_html(data: dict) -> str:
    items_rows = ""
    for i, item in enumerate(data["items"], 1):
        items_rows += f"""
        <tr>
            <td style="padding:8px;border-bottom:1px solid #eee;">{i}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;">{item['name']}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">{item['quantity']}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">৳{item['unit_price']:,.2f}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">৳{item['total']:,.2f}</td>
        </tr>"""

    company = data.get("company") or {}
    logo_html = f'<img src="{company["logo_url"]}" style="height:50px;" />' if company.get("logo_url") else ""

    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Invoice {data['invoice_number']}</title>
<style>
@media print {{ body {{ margin: 0; }} .no-print {{ display: none; }} }}
body {{ font-family: Arial, sans-serif; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; }}
</style></head><body>
<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #2563eb;padding-bottom:16px;margin-bottom:20px;">
<div>{logo_html}<h1 style="margin:0;color:#2563eb;">INVOICE</h1><p style="margin:4px 0;color:#666;">{data['invoice_number']}</p></div>
<div style="text-align:right;"><p style="margin:0;font-size:14px;">{company.get('name', '')}</p>
<p style="margin:2px 0;color:#666;font-size:12px;">{company.get('address', '')}</p>
<p style="margin:2px 0;color:#666;font-size:12px;">{company.get('phone', '')}</p></div></div>
<div style="display:flex;justify-content:space-between;margin-bottom:20px;">
<div><p style="margin:2px 0;"><strong>Bill To:</strong> {data['customer_name']}</p>
<p style="margin:2px 0;color:#666;">{data['customer_phone']}</p>
<p style="margin:2px 0;color:#666;font-size:12px;">{data['customer_address']}</p></div>
<div style="text-align:right;"><p style="margin:2px 0;"><strong>Date:</strong> {data['date']}</p>
<p style="margin:2px 0;"><strong>Order:</strong> {data['order_number']}</p>
<p style="margin:2px 0;"><strong>Payment:</strong> {data['payment_method']}</p>
<p style="margin:2px 0;"><strong>Status:</strong> <span style="color:{'#16a34a' if data['payment_status'] == 'paid' else '#dc2626'};">{data['payment_status'].upper()}</span></p></div></div>
<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
<thead><tr style="background:#f3f4f6;"><th style="padding:8px;text-align:left;">#</th>
<th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;text-align:center;">Qty</th>
<th style="padding:8px;text-align:right;">Price</th><th style="padding:8px;text-align:right;">Total</th></tr></thead>
<tbody>{items_rows}</tbody></table>
<div style="text-align:right;border-top:2px solid #2563eb;padding-top:12px;">
<p style="margin:4px 0;">Subtotal: ৳{data['subtotal']:,.2f}</p>
<p style="margin:4px 0;">Delivery: ৳{data['delivery_charge']:,.2f}</p>
{"<p style='margin:4px 0;color:#16a34a;'>Discount: -৳{data['discount']:,.2f}</p>" if data['discount'] > 0 else ""}
<p style="margin:8px 0;font-size:20px;font-weight:bold;">Total: ৳{data['total']:,.2f}</p>
<p style="margin:4px 0;color:#16a34a;">Paid: ৳{data['paid_amount']:,.2f}</p></div>
<div style="text-align:center;margin-top:30px;color:#999;font-size:11px;">
<p>Thank you for your purchase!</p></div>
<div class="no-print" style="text-align:center;margin-top:20px;">
<button onclick="window.print()" style="padding:10px 24px;background:#2563eb;color:white;border:none;border-radius:8px;cursor:pointer;font-size:14px;">Print Invoice</button></div>
</body></html>"""


@router.get("/{order_id}/invoice")
async def get_invoice(
    order_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    invoice_data = await _generate_invoice_data(order, db)
    html = _render_invoice_html(invoice_data)

    return HTMLResponse(content=html)


@router.get("/{order_id}/invoice/json")
async def get_invoice_json(
    order_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    return await _generate_invoice_data(order, db)
