import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select, update, or_

from app.core.database import async_session_factory
from app.models.vendor import Vendor
from app.models.inventory import Warehouse

VENDORS = [
    {"vendor_code": "VF-001", "company_name": "Fresh Foods Ltd", "contact_person": "Ahmed Rahman", "phone": "+8801711111111", "email": "sales@freshfoods.com", "address": "Dhaka"},
    {"vendor_code": "VM-002", "company_name": "Agro Mills BD", "contact_person": "Fatima Begum", "phone": "+8801722222222", "email": "info@agromills.com", "address": "Chittagong"},
    {"vendor_code": "VS-003", "company_name": "Spice World", "contact_person": "Kamal Hossain", "phone": "+8801733333333", "email": "sales@spiceworld.com", "address": "Khulna"},
    {"vendor_code": "VD-004", "company_name": "Daily Essentials", "contact_person": "Rina Akhter", "phone": "+8801744444444", "email": "info@dailyessentials.com", "address": "Rajshahi"},
    {"vendor_code": "VO-005", "company_name": "Pure Oils Co", "contact_person": "Salam Miah", "phone": "+8801755555555", "email": "sales@pureoils.com", "address": "Sylhet"},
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
                    location=f"Location {i}",
                    is_active=True,
                ))
            await db.commit()
            print("Seeded 3 warehouses")
        else:
            print(f"{len(existing_wh)} warehouses already exist")

        # Check if any vendors need vendor_code update (vendor_code is None)
        from sqlalchemy import null
        res = await db.execute(select(Vendor).where(Vendor.vendor_code.is_(null)))
        vendors_needing_update = res.scalars().all()
        
        if vendors_needing_update:
            print(f"Found {len(vendors_needing_update)} vendors without vendor_code, updating...")
            for vendor in vendors_needing_update:
                for v in VENDORS:
                    if vendor.company_name == v["company_name"]:
                        vendor.vendor_code = v["vendor_code"]
                        vendor.contact_person = v["contact_person"]
                        vendor.phone = v["phone"]
                        vendor.email = v["email"]
                        vendor.address = v["address"]
                        vendor.quality_rating = 4.5
                        vendor.delivery_rating = 4.2
                        vendor.price_rating = 4.0
                        print(f"Updated vendor: {vendor.company_name} with code {vendor.vendor_code}")
                        break
            await db.commit()
            print("Vendor updates committed")

        # Create new vendors that don't exist
        created = 0
        for v in VENDORS:
            res = await db.execute(select(Vendor).where(Vendor.vendor_code == v["vendor_code"]))
            if not res.scalar_one_or_none():
                db.add(Vendor(**v, is_active=True))
                created += 1
        if created > 0:
            await db.commit()
            print(f"Created {created} new vendors")

if __name__ == "__main__":
    asyncio.run(main())