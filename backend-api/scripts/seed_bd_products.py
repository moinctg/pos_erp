import asyncio
import os
import sys
import random
import re

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))


def _slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    return text.strip("-") or "item"

from sqlalchemy import select, func  # noqa: E402

from app.core.database import async_session  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.models.inventory import Warehouse, Inventory  # noqa: E402
from app.models.product import (  # noqa: E402
    Category,
    SubCategory,
    Unit,
    Product,
    ProductType,
)

# Import the seed dataset (english + bangla product names)
from bd_products_data import CATEGORIES  # noqa: E402

random.seed(42)

UNIT_DEFS = [
    ("Piece", "pc"),
    ("Kilogram", "kg"),
    ("Gram", "g"),
    ("Liter", "L"),
    ("Milliliter", "ml"),
    ("Pack", "pack"),
    ("Box", "box"),
    ("Dozen", "dozen"),
]

# Map category slug -> ProductType enum value
TYPE_MAP = {
    "rice-flour": "grocery",
    "pulses": "grocery",
    "spices": "grocery",
    "edible-oil": "grocery",
    "salt-sugar": "grocery",
    "snacks-biscuits": "grocery",
    "tea-coffee": "grocery",
    "vegetables": "vegetable",
    "fruits": "vegetable",
    "fish": "fish",
    "meat-poultry": "meat",
    "dairy-eggs": "grocery",
    "beverages": "grocery",
    "soap-detergent": "household",
    "personal-care": "household",
    "household": "household",
    "baby-care": "household",
    "stationery": "household",
    "bakery-bread": "grocery",
    "frozen-food": "grocery",
    "confectionery-sweets": "grocery",
    "packaged-food": "grocery",
}


def make_slug(text: str, used: set) -> str:
    base = _slugify(text) or "item"
    slug = base
    i = 1
    while slug in used:
        slug = f"{base}-{i}"
        i += 1
    used.add(slug)
    return slug


def guess_unit(name: str) -> str:
    n = name.lower()
    if any(k in n for k in ["kg", "kilo", "kajii", "kেজি"]):
        return "kg"
    if "ml" in n:
        return "ml"
    if "l" == n.split()[-1].replace(".", "") or "litre" in n or "liter" in n:
        return "L"
    if "g " in n or n.endswith("g") or "gram" in n:
        return "g"
    if "pcs" in n or "pc" in n or "piece" in n:
        return "pc"
    if any(k in n for k in ["pack", "box", "dozen", "bag", "pcs", "sheet", "roll"]):
        return "pack"
    return "pc"


def price_for(category_slug: str) -> tuple:
    """Return (purchase_price, selling_price)."""
    base = {
        "fish": (450, 600),
        "meat-poultry": (500, 680),
        "dairy-eggs": (60, 90),
        "vegetables": (25, 45),
        "fruits": (60, 110),
        "beverages": (25, 45),
        "bakery-bread": (40, 70),
        "frozen-food": (350, 500),
        "confectionery-sweets": (80, 140),
        "packaged-food": (70, 120),
        "soap-detergent": (45, 75),
        "personal-care": (90, 160),
        "household": (120, 220),
        "baby-care": (200, 360),
        "stationery": (20, 45),
        "rice-flour": (55, 75),
        "pulses": (110, 150),
        "spices": (80, 130),
        "edible-oil": (130, 175),
        "salt-sugar": (40, 60),
        "tea-coffee": (200, 320),
        "snacks-biscuits": (30, 55),
    }.get(category_slug, (50, 90))
    lo, hi = base
    purchase = round(random.uniform(lo, hi), 2)
    selling = round(purchase * random.uniform(1.15, 1.45), 2)
    return purchase, selling


async def main():
    async with async_session() as db:
        # Units
        units = {}
        res = await db.execute(select(Unit))
        for u in res.scalars().all():
            units[u.short_name] = u.id
        for name, short in UNIT_DEFS:
            if short not in units:
                u = Unit(name=name, short_name=short)
                db.add(u)
                await db.flush()
                units[short] = u.id

        slug_used: set = set()
        sku_count_res = await db.execute(select(func.count(Product.id)))
        counter = sku_count_res.scalar() or 0

        total_added = 0
        for cat in CATEGORIES:
            cat_slug = cat["slug"]
            res = await db.execute(select(Category).where(Category.slug == cat_slug))
            category = res.scalar_one_or_none()
            if not category:
                category = Category(
                    name=f"{cat['name']} ({cat['bangla']})",
                    slug=cat_slug,
                    description=cat["bangla"],
                )
                db.add(category)
                await db.flush()

            ptype = TYPE_MAP.get(cat_slug, "grocery")
            has_expiry = cat_slug in {"vegetables", "fruits", "fish", "meat-poultry", "bakery-bread", "frozen-food", "dairy-eggs"}

            for sub in cat["subcategories"]:
                res = await db.execute(
                    select(SubCategory).where(
                        SubCategory.category_id == category.id,
                        SubCategory.slug == sub["slug"],
                    )
                )
                subcat = res.scalar_one_or_none()
                if not subcat:
                    subcat = SubCategory(
                        category_id=category.id,
                        name=f"{sub['name']} ({sub['bangla']})",
                        slug=sub["slug"],
                    )
                    db.add(subcat)
                    await db.flush()

                for english, bangla in sub["products"]:
                    name = f"{english} ({bangla})"
                    counter += 1
                    sku = f"BD{counter:06d}"
                    slug = make_slug(english, slug_used)
                    exists = await db.execute(
                        select(func.count(Product.id)).where(
                            (Product.sku == sku) | (Product.slug == slug)
                        )
                    )
                    if exists.scalar():
                        continue
                    unit_short = guess_unit(english)
                    unit_id = units.get(unit_short)
                    purchase, selling = price_for(cat_slug)
                    product = Product(
                        sku=sku,
                        barcode=sku,
                        name=name,
                        slug=slug,
                        description=bangla,
                        product_type=ProductType(ptype),
                        category_id=category.id,
                        subcategory_id=subcat.id,
                        unit_id=unit_id,
                        purchase_price=purchase,
                        selling_price=selling,
                        wholesale_price=round(selling * 0.92, 2),
                        member_price=round(selling * 0.95, 2),
                        tax_percent=0.0,
                        min_stock_level=5,
                        max_stock_level=200,
                        is_active=True,
                        has_expiry=has_expiry,
                    )
                    db.add(product)
                    total_added += 1

        await db.commit()
        print(f"Seed complete. Added {total_added} new products across "
            f"{len(CATEGORIES)} categories.")

        # Ensure at least one warehouse exists for inventory
        res_wh = await db.execute(select(Warehouse).where(Warehouse.is_default == True))
        warehouse = res_wh.scalar_one_or_none()
        if not warehouse:
            res_wh = await db.execute(select(Warehouse).order_by(Warehouse.created_at.asc()).limit(1))
            warehouse = res_wh.scalar_one_or_none()
        if not warehouse:
            warehouse = Warehouse(
                name="Main Warehouse",
                code="WH-MAIN",
                location="Main",
                is_default=True,
                is_active=True,
            )
            db.add(warehouse)
            await db.flush()

        # Seed inventory for products that don't have any yet (idempotent)
        stock_added = 0
        res_prods = await db.execute(select(Product))
        for p in res_prods.scalars().all():
            has_inv = await db.execute(
                select(func.count(Inventory.id)).where(Inventory.product_id == p.id)
            )
            if has_inv.scalar():
                continue
            qty = random.randint(50, 500)
            db.add(Inventory(
                product_id=p.id,
                warehouse_id=warehouse.id,
                quantity=float(qty),
                reserved_quantity=0.0,
                available_quantity=float(qty),
            ))
            stock_added += 1
        await db.commit()
        if stock_added:
            print(f"Seeded inventory for {stock_added} products.")


if __name__ == "__main__":
    print(f"Database: {settings.DATABASE_URL}")
    asyncio.run(main())
