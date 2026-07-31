import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.inventory import Inventory, StockMovement, MovementType, Warehouse
from app.models.product import Product

logger = logging.getLogger("pos_erp.stock")


async def deduct_order_stock(db: AsyncSession, order, user_id: str | None = None):
    for item in order.items:
        product = await db.get(Product, item.product_id)
        if not product:
            continue
        from app.models.promotion import PromotionProduct as BOM
        bom_result = await db.execute(
            select(BOM).where(BOM.product_id == product.id)
        )
        bom_components = bom_result.scalars().all()
        if bom_components:
            for bom in bom_components:
                component_inv = await db.execute(
                    select(Inventory).where(
                        Inventory.product_id == bom.component_id,
                        Inventory.warehouse_id == (product.default_warehouse_id if hasattr(product, 'default_warehouse_id') else None),
                    )
                )
                inv = component_inv.scalar_one_or_none()
                if inv:
                    qty_to_deduct = item.quantity * bom.quantity
                    if bom.wastage_percent:
                        qty_to_deduct *= (1 + bom.wastage_percent / 100)
                    inv.quantity -= qty_to_deduct
                    movement = StockMovement(
                        product_id=bom.component_id,
                        warehouse_id=inv.warehouse_id,
                        quantity=-qty_to_deduct,
                        movement_type=MovementType.SALE,
                        reference_id=str(order.id),
                        created_by=user_id,
                    )
                    db.add(movement)
        else:
            inv_result = await db.execute(
                select(Inventory).where(Inventory.product_id == product.id)
            )
            inv = inv_result.scalar_one_or_none()
            if inv:
                inv.quantity -= item.quantity
                movement = StockMovement(
                    product_id=product.id,
                    warehouse_id=inv.warehouse_id,
                    quantity=-item.quantity,
                    movement_type=MovementType.SALE,
                    reference_id=str(order.id),
                    created_by=user_id,
                )
                db.add(movement)
    await db.flush()
    logger.info(f"Stock deducted for order {order.order_number}")
