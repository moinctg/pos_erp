import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select

from app.core.database import async_session_factory
from app.models.vendor import Vendor, VendorStatus
from app.models.inventory import Warehouse

VENDORS = [
    {"company_name": "Fresh Foods Ltd", "contact_person": "Ahmed Rahman", "phone": "+8801711111111", "email": "sales@freshfoods.com", "address": "Dhaka"},
    {"company_name": "Agro Mills BD", "contact_person": "Fatima Begum", "phone": "+8801722222222", "email": "info@agromills.com", "address": "Chittagong"},
    {"company_name": "Spice World", "contact_person": "Kamal Hossain", "phone": "+8801733333333", "email": "sales@spiceworld.com", "address": "Khulna"},
    {"company_name": "Daily Essentials", "contact_person": "Rina Akhter", "phone": "+8801744444444", "email": "info@dailyessentials.com", "address": "Rajshahi"},
    {"company_name": "Pure Oils Co", "contact_person": "Salam Miah", "phone": "+8801755555555", "email": "sales@pureoils.com", "address": "Sylhet"},
]

async def main():
    async with async_session_factory() as db:
        # Seed warehouses
        res = await db.execute(select(Warehouse))
        existing_wh = res.scalars().all()
        if not existing_wh:
            for i in range(1, 4):
                db.add(Warehouse(
                    name=f"Warehouse {i}",
                    code=f"WH-{i:02d}",
                    address=f"Location {i}",
                    is_active=True,
                ))
            await db.commit()
            print("Seeded 3 warehouses")
        else:
            print(f"{len(existing_wh)} warehouses already exist")

        # Seed vendors
        created = 0
        for v in VENDORS:
            res = await db.execute(select(Vendor).where(Vendor.company_name == v["company_name"]))
            if not res.scalar_one_or_none():
                db.add(Vendor(
                    **v,
                    status=VendorStatus.ACTIVE,
                    quality_rating=4.5,
                    delivery_rating=4.2,
                    price_rating=4.0,
                ))
                created += 1
        await db.commit()
        print(f"Seeded {created} vendors")

if __name__ == "__main__":
    asyncio.run(main())