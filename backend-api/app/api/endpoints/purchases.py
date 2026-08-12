from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text
from sqlalchemy.orm import selectinload
from uuid import uuid4
from datetime import datetime, timezone, date
import random, string

from app.core.database import get_db
from app.core.deps import require_permission
from app.models.purchase import PurchaseOrder, PurchaseOrderItem, PurchaseReceipt, PurchaseOrderStatus
from app.models.vendor import Vendor
from app.models.inventory import Warehouse, Inventory, StockMovement, MovementType
from app.models.product import Product
from app.models.user import User
from app.schemas.purchase import (
    PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse,
    PurchaseOrderListResponse, PurchaseOrderItemResponse,
    PurchaseReceiptCreate, PurchaseReceiptResponse,
    VendorPerformanceResponse, PODashboardResponse,
)

router = APIRouter(prefix="/purchases", tags=["Purchases"])


def generate_po_number() -> str:
    ts = datetime.now().strftime("%y%m%d")
    rand = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"PO-{ts}-{rand}"


def generate_receipt_number() -> str:
    ts = datetime.now().strftime("%y%m%d%H%M")
    rand = "".join(random.choices(string.digits, k=3))
    return f"GRN-{ts}-{rand}"


@router.get("/", response_model=PurchaseOrderListResponse)
async def list_purchase_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: str = Query(None),
    vendor_id: str = Query(None),
    date_from: str = Query(None),
    date_to: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:read")),
):
    query = text("""
        SELECT po.id, po.po_number, po.vendor_id, v.company_name as vendor_name,
               po.warehouse_id, w.name as warehouse_name, po.status::text,
               po.order_date, po.expected_delivery_date,
               po.subtotal, po.discount_amount, po.tax_amount, po.total_amount,
               po.notes, po.created_by, po.created_at
        FROM purchase_orders po
        JOIN vendors v ON po.vendor_id = v.id
        JOIN warehouses w ON po.warehouse_id = w.id
        WHERE 1=1
    """)
    params = {}

    if status:
        query = text(str(query) + " AND po.status = :status")
        params["status"] = status
    if vendor_id:
        query = text(str(query) + " AND po.vendor_id = :vid")
        params["vid"] = vendor_id
    if date_from:
        query = text(str(query) + " AND po.order_date >= :df")
        params["df"] = date_from
    if date_to:
        query = text(str(query) + " AND po.order_date <= :dt")
        params["dt"] = date_to

    count_query = text(f"SELECT COUNT(*) FROM ({str(query).replace('SELECT po.id, po.po_number', 'SELECT po.id')}) cnt")

    total = (await db.execute(count_query, params)).scalar()
    query = text(str(query) + " ORDER BY po.created_at DESC LIMIT :lim OFFSET :off")
    params["lim"] = size
    params["off"] = (page - 1) * size

    result = await db.execute(query, params)
    orders_raw = result.fetchall()

    orders = []
    for row in orders_raw:
        items_result = await db.execute(
            text("""
                SELECT poi.id, poi.product_id, p.name as product_name, p.sku as product_sku,
                       poi.quantity, poi.received_quantity, poi.unit_price, poi.total_price
                FROM purchase_order_items poi
                JOIN products p ON poi.product_id = p.id
                WHERE poi.purchase_order_id = :oid
            """),
            {"oid": row[0]},
        )
        items = [
            PurchaseOrderItemResponse(
                id=r[0], product_id=r[1], product_name=r[2], product_sku=r[3],
                quantity=float(r[4]), received_quantity=float(r[5]),
                unit_price=float(r[6]), total_price=float(r[7]),
            )
            for r in items_result.fetchall()
        ]

        orders.append(PurchaseOrderResponse(
            id=row[0], po_number=row[1], vendor_id=row[2], vendor_name=row[3],
            warehouse_id=row[4], warehouse_name=row[5], status=row[6],
            order_date=row[7], expected_delivery_date=row[8],
            subtotal=float(row[9]), discount_amount=float(row[10]),
            tax_amount=float(row[11]), total_amount=float(row[12]),
            notes=row[13], created_by=row[14], created_at=row[15],
            items=items,
        ))

    return PurchaseOrderListResponse(items=orders, total=total or 0, page=page, size=size)


@router.get("/dashboard", response_model=PODashboardResponse)
async def po_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:read")),
):
    total_pos = (await db.execute(select(func.count(PurchaseOrder.id)))).scalar() or 0

    pending_approval = (await db.execute(
        select(func.count(PurchaseOrder.id)).where(PurchaseOrder.status == PurchaseOrderStatus.PENDING)
    )).scalar() or 0

    overdue = (await db.execute(
        select(func.count(PurchaseOrder.id)).where(
            PurchaseOrder.status.in_([PurchaseOrderStatus.APPROVED, PurchaseOrderStatus.PARTIALLY_RECEIVED]),
            PurchaseOrder.expected_delivery_date.isnot(None),
            PurchaseOrder.expected_delivery_date < date.today(),
        )
    )).scalar() or 0

    received_this_month = (await db.execute(
        select(func.coalesce(func.sum(PurchaseOrder.total_amount), 0)).where(
            PurchaseOrder.status == PurchaseOrderStatus.RECEIVED,
            func.date_trunc("month", PurchaseOrder.delivered_at) == func.date_trunc("month", datetime.now(timezone.utc)),
        )
    )).scalar() or 0

    pending_total = (await db.execute(
        select(func.coalesce(func.sum(PurchaseOrder.total_amount), 0)).where(
            PurchaseOrder.status.in_([PurchaseOrderStatus.APPROVED, PurchaseOrderStatus.PARTIALLY_RECEIVED])
        )
    )).scalar() or 0

    return PODashboardResponse(
        total_pos=total_pos,
        pending_approval=pending_approval,
        overdue_deliveries=overdue,
        received_this_month=float(received_this_month),
        pending_receipt_total=float(pending_total),
    )


@router.get("/{po_id}", response_model=PurchaseOrderResponse)
async def get_purchase_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:read")),
):
    result = await db.execute(
        text("""
            SELECT po.id, po.po_number, po.vendor_id, v.company_name as vendor_name,
                   po.warehouse_id, w.name as warehouse_name, po.status::text,
                   po.order_date, po.expected_delivery_date,
                   po.subtotal, po.discount_amount, po.tax_amount, po.total_amount,
                   po.notes, po.created_by, po.created_at
            FROM purchase_orders po
            JOIN vendors v ON po.vendor_id = v.id
            JOIN warehouses w ON po.warehouse_id = w.id
            WHERE po.id = :oid
        """),
        {"oid": po_id},
    )
    row = result.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    items_result = await db.execute(
        text("""
            SELECT poi.id, poi.product_id, p.name, p.sku,
                   poi.quantity, poi.received_quantity, poi.unit_price, poi.total_price
            FROM purchase_order_items poi
            JOIN products p ON poi.product_id = p.id
            WHERE poi.purchase_order_id = :oid
        """),
        {"oid": po_id},
    )
    items = [
        PurchaseOrderItemResponse(
            id=r[0], product_id=r[1], product_name=r[2], product_sku=r[3],
            quantity=float(r[4]), received_quantity=float(r[5]),
            unit_price=float(r[6]), total_price=float(r[7]),
        )
        for r in items_result.fetchall()
    ]

    return PurchaseOrderResponse(
        id=row[0], po_number=row[1], vendor_id=row[2], vendor_name=row[3],
        warehouse_id=row[4], warehouse_name=row[5], status=row[6],
        order_date=row[7], expected_delivery_date=row[8],
        subtotal=float(row[9]), discount_amount=float(row[10]),
        tax_amount=float(row[11]), total_amount=float(row[12]),
        notes=row[13], created_by=row[14], created_at=row[15],
        items=items,
    )


@router.post("/", response_model=PurchaseOrderResponse, status_code=201)
async def create_purchase_order(
    data: PurchaseOrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    vendor = await db.execute(select(Vendor).where(Vendor.id == data.vendor_id))
    if not vendor.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Vendor not found")

    warehouse = await db.execute(select(Warehouse).where(Warehouse.id == data.warehouse_id))
    if not warehouse.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Warehouse not found")

    subtotal = 0.0
    items_list = []

    for item_data in data.items:
        product = await db.execute(select(Product).where(Product.id == item_data.product_id))
        if not product.scalar_one_or_none():
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")

        total_price = item_data.quantity * item_data.unit_price
        subtotal += total_price

        items_list.append(PurchaseOrderItem(
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            total_price=total_price,
        ))

    po = PurchaseOrder(
        po_number=generate_po_number(),
        vendor_id=data.vendor_id,
        warehouse_id=data.warehouse_id,
        expected_delivery_date=data.expected_delivery_date,
        notes=data.notes,
        subtotal=subtotal,
        total_amount=subtotal,
        created_by=current_user.id,
        items=items_list,
    )
    db.add(po)
    await db.flush()
    await db.refresh(po)

    return await get_purchase_order(str(po.id), db, current_user)


@router.put("/{po_id}", response_model=PurchaseOrderResponse)
async def update_purchase_order(
    po_id: str,
    data: PurchaseOrderUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status not in (PurchaseOrderStatus.DRAFT, PurchaseOrderStatus.PENDING):
        raise HTTPException(status_code=400, detail="Can only update draft/pending orders")

    if data.expected_delivery_date:
        po.expected_delivery_date = data.expected_delivery_date
    if data.notes:
        po.notes = data.notes

    await db.flush()
    return await get_purchase_order(po_id, db, current_user)


@router.post("/{po_id}/submit")
async def submit_purchase_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Only draft orders can be submitted")

    po.status = PurchaseOrderStatus.PENDING
    await db.flush()

    return {"message": "Purchase order submitted", "po_number": po.po_number}


@router.post("/{po_id}/approve")
async def approve_purchase_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status != PurchaseOrderStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending orders can be approved")

    po.status = PurchaseOrderStatus.APPROVED
    po.approved_by = current_user.id
    await db.flush()

    return {"message": "Purchase order approved", "po_number": po.po_number}


@router.post("/{po_id}/receive", status_code=201)
async def receive_goods(
    po_id: str,
    data: PurchaseReceiptCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(
        select(PurchaseOrder).options(selectinload(PurchaseOrder.items))
        .where(PurchaseOrder.id == po_id)
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    receipt = PurchaseReceipt(
        receipt_number=generate_receipt_number(),
        purchase_order_id=po_id,
        warehouse_id=po.warehouse_id,
        notes=data.notes,
        created_by=current_user.id,
    )
    db.add(receipt)

    all_received = True
    for item_data in data.items:
        for poi in po.items:
            if str(poi.product_id) == item_data.product_id:
                poi.received_quantity = (poi.received_quantity or 0) + item_data.quantity

                inv = await db.execute(
                    select(Inventory).where(
                        Inventory.product_id == poi.product_id,
                        Inventory.warehouse_id == po.warehouse_id,
                    )
                )
                inv_record = inv.scalar_one_or_none()
                if inv_record:
                    inv_record.quantity += item_data.quantity
                    inv_record.available_quantity += item_data.quantity
                else:
                    inv_record = Inventory(
                        product_id=poi.product_id,
                        warehouse_id=po.warehouse_id,
                        quantity=item_data.quantity,
                        available_quantity=item_data.quantity,
                        reserved_quantity=0,
                        reorder_level=10,
                        reorder_quantity=50,
                    )
                    db.add(inv_record)

                movement = StockMovement(
                    product_id=poi.product_id,
                    warehouse_id=po.warehouse_id,
                    movement_type=MovementType.PURCHASE,
                    quantity=item_data.quantity,
                    reference_type="purchase_order",
                    reference_id=uuid4(),
                    notes=f"Received from PO {po.po_number}",
                    created_by=current_user.id,
                )
                db.add(movement)

                if poi.received_quantity < poi.quantity:
                    all_received = False
                break

    po.status = PurchaseOrderStatus.RECEIVED if all_received else PurchaseOrderStatus.PARTIALLY_RECEIVED

    vendor = await db.execute(select(Vendor).where(Vendor.id == po.vendor_id))
    vendor_obj = vendor.scalar_one_or_none()
    if vendor_obj:
        received_total = sum(
            item_data.quantity * item_data.unit_price
            for item_data in data.items
        )
        vendor_obj.total_purchases += received_total
        vendor_obj.due_balance += received_total

    await db.flush()
    return {"message": "Goods received successfully", "receipt_number": receipt.receipt_number}


@router.post("/{po_id}/cancel")
async def cancel_purchase_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    po.status = PurchaseOrderStatus.CANCELLED
    await db.flush()

    return {"message": "Purchase order cancelled", "po_number": po.po_number}


@router.delete("/{po_id}")
async def delete_purchase_order(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:delete")),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    if po.status == PurchaseOrderStatus.RECEIVED:
        raise HTTPException(status_code=400, detail="Cannot delete received purchase order")

    await db.delete(po)
    await db.flush()

    return {"message": "Purchase order deleted", "po_number": po.po_number}


@router.get("/vendors/performance", response_model=list[VendorPerformanceResponse])
async def vendor_performance(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:read")),
):
    result = await db.execute(
        text("""
            SELECT v.id, v.company_name,
                   COUNT(po.id) as total_orders,
                   COALESCE(SUM(po.total_amount), 0) as total_spent,
                   v.quality_rating, v.delivery_rating, v.price_rating
            FROM vendors v
            LEFT JOIN purchase_orders po ON v.id = po.vendor_id
            WHERE v.is_active = TRUE
            GROUP BY v.id, v.company_name, v.quality_rating, v.delivery_rating, v.price_rating
            ORDER BY total_spent DESC
        """)
    )
    rows = result.fetchall()

    return [
        VendorPerformanceResponse(
            vendor_id=row[0], vendor_name=row[1],
            total_orders=row[2], total_spent=float(row[3]),
            avg_delivery_days=0, quality_rating=float(row[4] or 0),
            delivery_rating=float(row[5] or 0), price_rating=float(row[6] or 0),
            overall_score=round((float(row[4] or 0) * 0.4 + float(row[5] or 0) * 0.35 + float(row[6] or 0) * 0.25), 2),
        )
        for row in rows
    ]


@router.get("/{po_id}/receipts", response_model=list[PurchaseReceiptResponse])
async def get_po_receipts(
    po_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:read")),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Purchase order not found")

    receipts = await db.execute(
        select(PurchaseReceipt).where(PurchaseReceipt.purchase_order_id == po_id)
        .order_by(PurchaseReceipt.created_at.desc())
    )
    return [
        PurchaseReceiptResponse(
            id=r.id, receipt_number=r.receipt_number,
            purchase_order_id=r.purchase_order_id,
            received_date=r.received_date, notes=r.notes,
            created_by=r.created_by,
        )
        for r in receipts.scalars().all()
    ]


@router.get("/comparison/suppliers")
async def supplier_comparison(
    product_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:read")),
):
    result = await db.execute(
        text("""
            SELECT v.id, v.company_name, vp.price, v.delivery_rating,
                   v.quality_rating, vp.lead_time_days, vp.is_preferred
            FROM vendor_products vp
            JOIN vendors v ON vp.vendor_id = v.id
            WHERE vp.product_id = :pid AND v.is_active = TRUE
            ORDER BY vp.price ASC
        """),
        {"pid": product_id},
    )
    rows = result.fetchall()

    if not rows:
        return {"message": "No suppliers found for this product", "suppliers": []}

    cheapest = min(rows, key=lambda r: float(r[2]))
    highest_quality = max(rows, key=lambda r: float(r[4]))

    suppliers = []
    for r in rows:
        score = float(r[4]) * 0.4 + float(r[3]) * 0.35 + (1 - float(r[2]) / max(float(cheapest[2]), 0.01)) * 0.25 * 5
        suppliers.append({
            "vendor_id": str(r[0]),
            "vendor_name": r[1],
            "price": float(r[2]),
            "delivery_rating": float(r[3]),
            "quality_rating": float(r[4]),
            "lead_time_days": r[5],
            "is_preferred": r[6],
            "score": round(score, 2),
        })

    return {
        "suppliers": sorted(suppliers, key=lambda s: s["score"], reverse=True),
        "cheapest": {"vendor_name": cheapest[1], "price": float(cheapest[2])},
        "highest_quality": {"vendor_name": highest_quality[1], "quality_rating": float(highest_quality[4])},
    }


@router.post("/auto-reorder")
async def auto_generate_reorder(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(
        text("""
            SELECT p.id, p.name, i.warehouse_id, i.reorder_quantity,
                   COALESCE(vp.vendor_id, (SELECT vendor_id FROM vendor_products WHERE product_id = p.id LIMIT 1)) as vendor_id,
                   COALESCE(vp.price, 0) as price
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            LEFT JOIN vendor_products vp ON p.id = vp.product_id AND vp.is_preferred = TRUE
            WHERE i.quantity <= i.reorder_level
              AND i.reorder_quantity > 0
            ORDER BY p.name
        """)
    )
    rows = result.fetchall()

    if not rows:
        return {"message": "No products need reordering", "pos_created": 0}

    from collections import defaultdict
    vendor_groups = defaultdict(list)
    for r in rows:
        vendor_groups[r[4] or "unknown"].append({
            "product_id": r[0],
            "name": r[1],
            "qty": float(r[3]),
            "price": float(r[5]),
        })

    pos_created = []
    for vendor_id, items in vendor_groups.items():
        if vendor_id == "unknown":
            continue
        vendor = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
        if not vendor.scalar_one_or_none():
            continue

        subtotal = sum(i["qty"] * i["price"] for i in items)
        po = PurchaseOrder(
            po_number=generate_po_number(),
            vendor_id=vendor_id,
            warehouse_id=rows[0][2],
            status=PurchaseOrderStatus.DRAFT,
            subtotal=subtotal,
            total_amount=subtotal,
            created_by=current_user.id,
            notes="Auto-generated reorder from low stock alert",
        )
        po.items = [
            PurchaseOrderItem(
                product_id=i["product_id"],
                quantity=i["qty"],
                unit_price=i["price"],
                total_price=i["qty"] * i["price"],
            )
            for i in items
        ]
        db.add(po)
        await db.flush()
        pos_created.append({
            "vendor_id": vendor_id,
            "po_number": po.po_number,
            "items_count": len(items),
            "total_amount": subtotal,
        })

    return {
        "message": f"Generated {len(pos_created)} purchase orders",
        "total_pos": len(pos_created),
        "pos": pos_created,
    }


@router.post("/return")
async def purchase_return(
    po_id: str = Query(...),
    product_id: str = Query(...),
    quantity: float = Query(...),
    reason: str = Query("Defective/ damaged goods"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("purchase:write")),
):
    result = await db.execute(
        select(PurchaseOrder).options(selectinload(PurchaseOrder.items))
        .where(PurchaseOrder.id == po_id)
    )
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    item = None
    for poi in po.items:
        if str(poi.product_id) == product_id:
            item = poi
            break
    if not item:
        raise HTTPException(status_code=404, detail="Product not found in this PO")
    if quantity > item.received_quantity:
        raise HTTPException(status_code=400, detail=f"Cannot return more than received ({item.received_quantity})")

    inv = await db.execute(
        select(Inventory).where(
            Inventory.product_id == product_id,
            Inventory.warehouse_id == po.warehouse_id,
        )
    )
    inv_record = inv.scalar_one_or_none()
    if inv_record:
        inv_record.quantity -= quantity
        inv_record.available_quantity -= quantity

    item.received_quantity -= quantity
    vendor = await db.execute(select(Vendor).where(Vendor.id == po.vendor_id))
    vendor_obj = vendor.scalar_one_or_none()
    if vendor_obj:
        return_amount = quantity * item.unit_price
        vendor_obj.due_balance -= return_amount

    movement = StockMovement(
        product_id=product_id,
        warehouse_id=po.warehouse_id,
        movement_type=MovementType.RETURN,
        quantity=-quantity,
        reference_type="purchase_return",
        reference_id=po.id,
        notes=f"Return to vendor {po.po_number}: {reason}",
        created_by=current_user.id,
    )
    db.add(movement)
    await db.flush()

    return {
        "message": f"Returned {quantity} units to vendor",
        "po_number": po.po_number,
        "product_id": product_id,
        "quantity": quantity,
        "reason": reason,
    }
