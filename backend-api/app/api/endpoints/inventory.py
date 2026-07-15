from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, text, or_
from sqlalchemy.orm import selectinload
from uuid import uuid4
from datetime import datetime, timezone
import random, string

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.models.inventory import Warehouse, Inventory, StockMovement, Batch, MovementType
from app.models.product import Product
from app.models.user import User
from app.schemas.inventory import (
    WarehouseCreate, WarehouseUpdate, WarehouseResponse,
    InventoryItemResponse,
    StockInRequest, StockOutRequest, StockTransferRequest, StockAdjustmentRequest,
    StockMovementResponse,
    BatchCreate, BatchUpdate, BatchResponse,
    ReorderLevelUpdate,
)

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("/warehouses")
async def list_warehouses(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    result = await db.execute(select(Warehouse).order_by(Warehouse.name))
    warehouses = result.scalars().all()
    return {"items": warehouses, "total": len(warehouses)}


@router.post("/warehouses", response_model=WarehouseResponse, status_code=201)
async def create_warehouse(
    data: WarehouseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    existing = await db.execute(select(Warehouse).where(
        (Warehouse.code == data.code) | (Warehouse.name == data.name)
    ))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Warehouse with this code/name already exists")

    warehouse = Warehouse(**data.model_dump())
    db.add(warehouse)
    await db.flush()
    await db.refresh(warehouse)
    return warehouse


@router.put("/warehouses/{warehouse_id}", response_model=WarehouseResponse)
async def update_warehouse(
    warehouse_id: str,
    data: WarehouseUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    result = await db.execute(select(Warehouse).where(Warehouse.id == warehouse_id))
    warehouse = result.scalar_one_or_none()
    if not warehouse:
        raise HTTPException(status_code=404, detail="Warehouse not found")

    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(warehouse, key, val)

    await db.flush()
    await db.refresh(warehouse)
    return warehouse


@router.get("/stock", response_model=list[InventoryItemResponse])
async def list_inventory(
    warehouse_id: str = Query(None),
    low_stock: bool = Query(False),
    search: str = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    query = text("""
        SELECT i.id, i.product_id, p.name as product_name, p.sku as product_sku,
               p.barcode as product_barcode, i.warehouse_id, w.name as warehouse_name,
               i.quantity, i.reserved_quantity, i.available_quantity,
               i.reorder_level, i.reorder_quantity, i.updated_at
        FROM inventory i
        JOIN products p ON i.product_id = p.id
        JOIN warehouses w ON i.warehouse_id = w.id
        WHERE 1=1
    """)
    params = {}

    if warehouse_id:
        query = text(str(query) + " AND i.warehouse_id = :wid")
        params["wid"] = warehouse_id

    if low_stock:
        query = text(str(query) + " AND i.quantity <= i.reorder_level")

    if search:
        query = text(str(query) + " AND (p.name ILIKE :search OR p.sku ILIKE :search)")
        params["search"] = f"%{search}%"

    query = text(str(query) + " ORDER BY p.name")
    result = await db.execute(query, params)
    rows = result.fetchall()

    return [
        InventoryItemResponse(
            id=row[0], product_id=row[1], product_name=row[2],
            product_sku=row[3], product_barcode=row[4],
            warehouse_id=row[5], warehouse_name=row[6],
            quantity=float(row[7]), reserved_quantity=float(row[8]),
            available_quantity=float(row[9]), reorder_level=float(row[10]),
            reorder_quantity=float(row[11]), updated_at=row[12],
        )
        for row in rows
    ]


@router.get("/stock/{product_id}")
async def get_product_stock(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    result = await db.execute(
        text("""
            SELECT i.id, p.name, p.sku, i.quantity, i.reserved_quantity,
                   i.available_quantity, i.reorder_level, i.reorder_quantity,
                   w.id as wid, w.name as wname
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            WHERE i.product_id = :pid
        """),
        {"pid": product_id},
    )
    rows = result.fetchall()

    if not rows:
        raise HTTPException(status_code=404, detail="Product not found in inventory")

    return [
        {
            "warehouse_id": str(row[8]),
            "warehouse_name": row[9],
            "quantity": float(row[3]),
            "reserved": float(row[4]),
            "available": float(row[5]),
            "reorder_level": float(row[6]),
            "reorder_quantity": float(row[7]),
        }
        for row in rows
    ]


@router.post("/stock-in", status_code=201)
async def stock_in(
    data: StockInRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    product = await db.execute(select(Product).where(Product.id == data.product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    warehouse = await db.execute(select(Warehouse).where(Warehouse.id == data.warehouse_id))
    if not warehouse.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Warehouse not found")

    inventory = await db.execute(
        select(Inventory).where(
            Inventory.product_id == data.product_id,
            Inventory.warehouse_id == data.warehouse_id,
        )
    )
    inv = inventory.scalar_one_or_none()

    if inv:
        inv.quantity += data.quantity
        inv.available_quantity += data.quantity
    else:
        inv = Inventory(
            product_id=data.product_id,
            warehouse_id=data.warehouse_id,
            quantity=data.quantity,
            available_quantity=data.quantity,
            reserved_quantity=0,
            reorder_level=10,
            reorder_quantity=50,
        )
        db.add(inv)

    if data.batch_number:
        batch = Batch(
            product_id=data.product_id,
            batch_number=data.batch_number,
            quantity=data.quantity,
            purchase_price=data.purchase_price or 0,
            expiry_date=data.expiry_date,
        )
        db.add(batch)

    movement = StockMovement(
        product_id=data.product_id,
        warehouse_id=data.warehouse_id,
        movement_type=MovementType.PURCHASE,
        quantity=data.quantity,
        reference_type="stock_in",
        notes=data.notes or "Stock received",
        created_by=current_user.id,
    )
    db.add(movement)

    await db.flush()
    return {"message": f"Successfully added {data.quantity} units to inventory"}


@router.post("/stock-out", status_code=201)
async def stock_out(
    data: StockOutRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    inventory = await db.execute(
        select(Inventory).where(
            Inventory.product_id == data.product_id,
            Inventory.warehouse_id == data.warehouse_id,
        )
    )
    inv = inventory.scalar_one_or_none()
    if not inv or inv.available_quantity < data.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")

    inv.quantity -= data.quantity
    inv.available_quantity -= data.quantity

    movement = StockMovement(
        product_id=data.product_id,
        warehouse_id=data.warehouse_id,
        movement_type=MovementType.SALE,
        quantity=-data.quantity,
        reference_type=data.reason,
        reference_id=data.reference_id,
        notes=data.notes or "Stock removed",
        created_by=current_user.id,
    )
    db.add(movement)

    await db.flush()
    return {"message": f"Successfully removed {data.quantity} units from inventory"}


@router.post("/transfer", status_code=201)
async def transfer_stock(
    data: StockTransferRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    from_inv = await db.execute(
        select(Inventory).where(
            Inventory.product_id == data.product_id,
            Inventory.warehouse_id == data.from_warehouse_id,
        )
    )
    source = from_inv.scalar_one_or_none()
    if not source or source.available_quantity < data.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock in source warehouse")

    to_inv = await db.execute(
        select(Inventory).where(
            Inventory.product_id == data.product_id,
            Inventory.warehouse_id == data.to_warehouse_id,
        )
    )
    dest = to_inv.scalar_one_or_none()

    source.quantity -= data.quantity
    source.available_quantity -= data.quantity

    if dest:
        dest.quantity += data.quantity
        dest.available_quantity += data.quantity
    else:
        dest = Inventory(
            product_id=data.product_id,
            warehouse_id=data.to_warehouse_id,
            quantity=data.quantity,
            available_quantity=data.quantity,
            reserved_quantity=0,
        )
        db.add(dest)

    movement_out = StockMovement(
        product_id=data.product_id,
        warehouse_id=data.from_warehouse_id,
        movement_type=MovementType.TRANSFER,
        quantity=-data.quantity,
        reference_type="transfer_out",
        notes=data.notes or f"Transferred to warehouse {data.to_warehouse_id}",
        created_by=current_user.id,
    )
    movement_in = StockMovement(
        product_id=data.product_id,
        warehouse_id=data.to_warehouse_id,
        movement_type=MovementType.TRANSFER,
        quantity=data.quantity,
        reference_type="transfer_in",
        notes=data.notes or f"Transferred from warehouse {data.from_warehouse_id}",
        created_by=current_user.id,
    )
    db.add(movement_out)
    db.add(movement_in)

    await db.flush()
    return {"message": f"Successfully transferred {data.quantity} units between warehouses"}


@router.post("/adjust", status_code=201)
async def adjust_stock(
    data: StockAdjustmentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    inventory = await db.execute(
        select(Inventory).where(
            Inventory.product_id == data.product_id,
            Inventory.warehouse_id == data.warehouse_id,
        )
    )
    inv = inventory.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")

    diff = data.new_quantity - inv.quantity
    inv.quantity = data.new_quantity
    inv.available_quantity = data.new_quantity - inv.reserved_quantity

    movement = StockMovement(
        product_id=data.product_id,
        warehouse_id=data.warehouse_id,
        movement_type=MovementType.ADJUSTMENT,
        quantity=diff,
        reference_type="adjustment",
        notes=f"Adjusted from {inv.quantity - diff:.2f} to {data.new_quantity:.2f}: {data.reason}",
        created_by=current_user.id,
    )
    db.add(movement)

    await db.flush()
    return {"message": f"Stock adjusted. Change: {diff:+.2f} units"}


@router.post("/reorder-level", status_code=201)
async def update_reorder_level(
    data: ReorderLevelUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    inventory = await db.execute(
        select(Inventory).where(
            Inventory.product_id == data.product_id,
            Inventory.warehouse_id == data.warehouse_id,
        )
    )
    inv = inventory.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")

    inv.reorder_level = data.reorder_level
    if data.reorder_quantity > 0:
        inv.reorder_quantity = data.reorder_quantity

    await db.flush()
    return {"message": f"Reorder level set to {data.reorder_level}, reorder qty to {data.reorder_quantity}"}


@router.get("/movements", response_model=list[StockMovementResponse])
async def list_movements(
    product_id: str = Query(None),
    warehouse_id: str = Query(None),
    movement_type: str = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    query = text("""
        SELECT sm.id, sm.product_id, p.name as product_name,
               sm.warehouse_id, w.name as warehouse_name,
               sm.movement_type, sm.quantity, sm.reference_type,
               sm.reference_id, sm.notes, sm.created_at
        FROM stock_movements sm
        JOIN products p ON sm.product_id = p.id
        JOIN warehouses w ON sm.warehouse_id = w.id
        WHERE 1=1
    """)
    params = {}

    if product_id:
        query = text(str(query) + " AND sm.product_id = :pid")
        params["pid"] = product_id
    if warehouse_id:
        query = text(str(query) + " AND sm.warehouse_id = :wid")
        params["wid"] = warehouse_id
    if movement_type:
        query = text(str(query) + " AND sm.movement_type = :mt")
        params["mt"] = movement_type

    query = text(str(query) + " ORDER BY sm.created_at DESC LIMIT :lim")
    params["lim"] = limit

    result = await db.execute(query, params)
    rows = result.fetchall()

    return [
        StockMovementResponse(
            id=row[0], product_id=row[1], product_name=row[2],
            warehouse_id=row[3], warehouse_name=row[4],
            movement_type=row[5], quantity=float(row[6]),
            reference_type=row[7], reference_id=str(row[8]) if row[8] else None,
            notes=row[9], created_at=row[10],
        )
        for row in rows
    ]


@router.get("/batches", response_model=list[BatchResponse])
async def list_batches(
    product_id: str = Query(None),
    expiring_soon: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    query = text("""
        SELECT b.id, b.product_id, p.name as product_name,
               b.batch_number, b.quantity, b.purchase_price,
               b.manufacturing_date, b.expiry_date, b.is_active, b.created_at
        FROM batches b
        JOIN products p ON b.product_id = p.id
        WHERE 1=1
    """)
    params = {}

    if product_id:
        query = text(str(query) + " AND b.product_id = :pid")
        params["pid"] = product_id

    if expiring_soon:
        from datetime import date
        thirty_days = date.today()
        query = text(str(query) + " AND b.expiry_date IS NOT NULL AND b.expiry_date <= :expiry AND b.expiry_date >= :today")
        from datetime import timedelta
        params["expiry"] = thirty_days + timedelta(days=30)
        params["today"] = thirty_days

    query = text(str(query) + " ORDER BY b.created_at DESC")
    result = await db.execute(query, params)
    rows = result.fetchall()

    return [
        BatchResponse(
            id=row[0], product_id=row[1], product_name=row[2],
            batch_number=row[3], quantity=float(row[4]),
            purchase_price=float(row[5]), manufacturing_date=row[6],
            expiry_date=row[7], is_active=row[8], created_at=row[9],
        )
        for row in rows
    ]


@router.post("/batches", response_model=BatchResponse, status_code=201)
async def create_batch(
    data: BatchCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    product = await db.execute(select(Product).where(Product.id == data.product_id))
    if not product.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Product not found")

    batch = Batch(**data.model_dump())
    db.add(batch)
    await db.flush()
    await db.refresh(batch)

    result = await db.execute(
        text("""
            SELECT b.id, b.product_id, p.name, b.batch_number, b.quantity,
                   b.purchase_price, b.manufacturing_date, b.expiry_date,
                   b.is_active, b.created_at
            FROM batches b JOIN products p ON b.product_id = p.id
            WHERE b.id = :bid
        """),
        {"bid": batch.id},
    )
    row = result.fetchone()
    return BatchResponse(
        id=row[0], product_id=row[1], product_name=row[2],
        batch_number=row[3], quantity=float(row[4]),
        purchase_price=float(row[5]), manufacturing_date=row[6],
        expiry_date=row[7], is_active=row[8], created_at=row[9],
    )


@router.get("/low-stock-alerts")
async def low_stock_alerts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    result = await db.execute(
        text("""
            SELECT p.id, p.name, p.sku, i.quantity, i.reorder_level,
                   COALESCE(s.total_sold, 0) as sold_30,
                   w.name as warehouse_name
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            LEFT JOIN (
                SELECT oi.product_id, SUM(oi.quantity) as total_sold
                FROM order_items oi
                JOIN orders o ON oi.order_id = o.id
                WHERE o.created_at >= NOW() - INTERVAL '30 days'
                  AND o.status != 'cancelled'
                GROUP BY oi.product_id
            ) s ON p.id = s.product_id
            WHERE i.quantity <= i.reorder_level
            ORDER BY (i.quantity::float / NULLIF(i.reorder_level, 0)) ASC
        """)
    )
    rows = result.fetchall()

    items = []
    for row in rows:
        stock = float(row[3])
        sold = float(row[5])
        daily = sold / 30 if sold > 0 else 0
        days_left = int(stock / max(daily, 0.01)) if daily > 0 else 999

        items.append({
            "product_id": str(row[0]),
            "product_name": row[1],
            "sku": row[2],
            "current_stock": stock,
            "reorder_level": float(row[4]),
            "sold_last_30_days": sold,
            "estimated_days_remaining": days_left,
            "warehouse": row[6],
        })

    return {
        "total_alerts": len(items),
        "critical_count": sum(1 for i in items if i["estimated_days_remaining"] <= 3),
        "items": items,
    }


@router.get("/abc-analysis")
async def abc_analysis(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    result = await db.execute(
        text("""
            WITH product_sales AS (
                SELECT p.id, p.name, p.sku,
                       COALESCE(SUM(oi.quantity * oi.unit_price), 0) as revenue,
                       COALESCE(SUM(oi.quantity), 0) as qty_sold
                FROM products p
                LEFT JOIN order_items oi ON p.id = oi.product_id
                LEFT JOIN orders o ON oi.order_id = o.id
                    AND o.created_at >= NOW() - INTERVAL '180 days'
                    AND o.status != 'cancelled'
                WHERE p.is_active = TRUE
                GROUP BY p.id, p.name, p.sku
            ),
            ranked AS (
                SELECT *, SUM(revenue) OVER (ORDER BY revenue DESC) as running_total,
                       SUM(revenue) OVER () as total_revenue
                FROM product_sales
            )
            SELECT id, name, sku, revenue, qty_sold,
                   ROUND(revenue / NULLIF(total_revenue, 0) * 100, 1) as pct,
                   ROUND(running_total / NULLIF(total_revenue, 0) * 100, 1) as cumulative_pct
            FROM ranked
            ORDER BY revenue DESC
            LIMIT 200
        """)
    )
    rows = result.fetchall()
    a_items = []
    b_items = []
    c_items = []
    for r in rows:
        item = {
            "product_id": str(r[0]),
            "name": r[1],
            "sku": r[2],
            "revenue": float(r[3]),
            "quantity_sold": float(r[4]),
            "revenue_pct": float(r[5]),
            "cumulative_pct": float(r[6]),
        }
        if float(r[6]) <= 70:
            item["category"] = "A"
            a_items.append(item)
        elif float(r[6]) <= 90:
            item["category"] = "B"
            b_items.append(item)
        else:
            item["category"] = "C"
            c_items.append(item)

    return {
        "a_items": {"count": len(a_items), "revenue_pct": sum(i["revenue_pct"] for i in a_items), "items": a_items[:30]},
        "b_items": {"count": len(b_items), "revenue_pct": sum(i["revenue_pct"] for i in b_items), "items": b_items[:30]},
        "c_items": {"count": len(c_items), "revenue_pct": sum(i["revenue_pct"] for i in c_items), "items": c_items[:30]},
        "recommendation": "A items need tight inventory control and accurate forecasting. C items can have relaxed controls.",
    }


@router.post("/physical-count")
async def physical_count(
    warehouse_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    result = await db.execute(
        text("""
            SELECT i.id, i.product_id, p.name, p.sku, i.quantity, i.available_quantity
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            WHERE i.warehouse_id = :wid
            ORDER BY p.name
        """),
        {"wid": warehouse_id},
    )
    rows = result.fetchall()
    return {
        "warehouse_id": warehouse_id,
        "count_date": str(datetime.now(timezone.utc).date()),
        "total_products": len(rows),
        "items": [
            {
                "inventory_id": str(r[0]),
                "product_id": str(r[1]),
                "product_name": r[2],
                "sku": r[3],
                "system_quantity": float(r[4]),
                "system_available": float(r[5]),
                "physical_quantity": None,
                "variance": None,
            }
            for r in rows
        ],
    }


@router.post("/physical-count-adjust")
async def physical_count_adjust(
    inventory_id: str = Query(...),
    physical_quantity: float = Query(...),
    reason: str = Query("Physical count adjustment"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:write")),
):
    result = await db.execute(select(Inventory).where(Inventory.id == inventory_id))
    inv = result.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")

    diff = physical_quantity - inv.quantity
    inv.quantity = physical_quantity
    inv.available_quantity = physical_quantity - inv.reserved_quantity

    movement = StockMovement(
        product_id=inv.product_id,
        warehouse_id=inv.warehouse_id,
        movement_type=MovementType.ADJUSTMENT,
        quantity=diff,
        reference_type="physical_count",
        notes=f"Physical count: system={inv.quantity - diff:.2f}, actual={physical_quantity:.2f}, diff={diff:+.2f}. {reason}",
        created_by=current_user.id,
    )
    db.add(movement)
    await db.flush()

    return {
        "message": "Physical count recorded",
        "product_id": str(inv.product_id),
        "previous_quantity": float(inv.quantity - diff),
        "new_quantity": physical_quantity,
        "variance": diff,
    }


@router.get("/expiry-alerts")
async def expiry_alerts(
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    from datetime import date, timedelta
    cutoff = date.today() + timedelta(days=days)
    result = await db.execute(
        text("""
            SELECT DISTINCT b.id, b.product_id, p.name, p.sku, b.batch_number,
                   b.quantity, b.expiry_date
            FROM batches b
            JOIN products p ON b.product_id = p.id
            WHERE b.expiry_date IS NOT NULL
              AND b.expiry_date <= :cutoff
              AND b.expiry_date >= CURRENT_DATE
              AND b.is_active = TRUE
            ORDER BY b.expiry_date ASC
        """),
        {"cutoff": cutoff},
    )
    rows = result.fetchall()
    today = date.today()
    items = []
    for r in rows:
        expiry = r[6]
        items.append({
            "batch_id": str(r[0]),
            "product_id": str(r[1]),
            "product_name": r[2],
            "sku": r[3],
            "batch_number": r[4],
            "quantity": float(r[5]),
            "expiry_date": str(expiry),
            "days_remaining": (expiry - today).days if expiry else 999,
            "status": "critical" if (expiry - today).days <= 7 else "warning" if (expiry - today).days <= 30 else "notice",
            "action": "DISCOUNT & SELL NOW" if (expiry - today).days <= 7 else "MARKDOWN" if (expiry - today).days <= 30 else "MONITOR",
        })
    return {
        "total_expiring": len(items),
        "critical": sum(1 for i in items if i["status"] == "critical"),
        "warning": sum(1 for i in items if i["status"] == "warning"),
        "items": items,
    }


@router.get("/auto-reorder-suggestions")
async def auto_reorder_suggestions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("inventory:read")),
):
    result = await db.execute(
        text("""
            SELECT p.id, p.name, p.sku, i.quantity, i.reorder_level, i.reorder_quantity,
                   COALESCE(s.monthly_avg, 0) as monthly_avg,
                   w.id as wid, w.name as wname,
                   COALESCE(vp.vendor_count, 0) as vendor_count
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            LEFT JOIN (
                SELECT product_id, SUM(quantity)::float / 3 as monthly_avg
                FROM order_items oi
                JOIN orders o ON oi.order_id = o.id
                WHERE o.created_at >= NOW() - INTERVAL '90 days'
                  AND o.status != 'cancelled'
                GROUP BY product_id
            ) s ON p.id = s.product_id
            LEFT JOIN (
                SELECT product_id, COUNT(DISTINCT vendor_id) as vendor_count
                FROM vendor_products
                GROUP BY product_id
            ) vp ON p.id = vp.product_id
            WHERE i.quantity <= i.reorder_level
            ORDER BY (i.quantity::float / NULLIF(i.reorder_level, 0)) ASC
        """)
    )
    rows = result.fetchall()
    suggestions = []
    for r in rows:
        stock = float(r[3])
        reorder_qty = float(r[5])
        monthly_avg = float(r[6])
        suggest_qty = max(reorder_qty, int(monthly_avg * 1.5))
        suggestions.append({
            "product_id": str(r[0]),
            "product_name": r[1],
            "sku": r[2],
            "current_stock": stock,
            "reorder_level": float(r[4]),
            "reorder_quantity": reorder_qty,
            "monthly_avg_sales": monthly_avg,
            "suggested_order_qty": suggest_qty,
            "warehouse": r[8],
            "vendor_count": r[9],
        })
    return {
        "total_suggestions": len(suggestions),
        "items": suggestions,
        "message": "These products are below reorder level. Suggested quantities are based on 1.5x monthly average sales.",
    }
