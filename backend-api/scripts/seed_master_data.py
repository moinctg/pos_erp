import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select, update, or_

from app.core.database import async_session
from app.models.vendor import Vendor
from app.models.inventory import Warehouse
from app.models.product import Brand

VENDORS = [
    {"vendor_code": "VF-001", "company_name": "Fresh Foods Ltd", "contact_person": "Ahmed Rahman", "phone": "+8801711111111", "email": "sales@freshfoods.com", "address": "Dhaka", "credit_limit": 100000, "lead_time_days": 3, "min_order_amount": 500, "communication_rating": 4.5, "overall_rating": 4.3, "delivery_rating": 4.2, "quality_rating": 4.5, "price_rating": 4.0},
    {"vendor_code": "VM-002", "company_name": "Agro Mills BD", "contact_person": "Fatima Begum", "phone": "+8801722222222", "email": "info@agromills.com", "address": "Chittagong", "credit_limit": 80000, "lead_time_days": 5, "min_order_amount": 1000, "communication_rating": 4.0, "overall_rating": 4.1, "delivery_rating": 4.0, "quality_rating": 4.2, "price_rating": 4.0},
    {"vendor_code": "VS-003", "company_name": "Spice World", "contact_person": "Kamal Hossain", "phone": "+8801733333333", "email": "sales@spiceworld.com", "address": "Khulna", "credit_limit": 60000, "lead_time_days": 4, "min_order_amount": 300, "communication_rating": 4.2, "overall_rating": 4.2, "delivery_rating": 4.0, "quality_rating": 4.3, "price_rating": 4.1},
    {"vendor_code": "VD-004", "company_name": "Daily Essentials", "contact_person": "Rina Akhter", "phone": "+8801744444444", "email": "info@dailyessentials.com", "address": "Rajshahi", "credit_limit": 50000, "lead_time_days": 3, "min_order_amount": 200, "communication_rating": 4.8, "overall_rating": 4.5, "delivery_rating": 4.5, "quality_rating": 4.4, "price_rating": 4.3},
    {"vendor_code": "VO-005", "company_name": "Pure Oils Co", "contact_person": "Salam Miah", "phone": "+8801755555555", "email": "sales@pureoils.com", "address": "Sylhet", "credit_limit": 120000, "lead_time_days": 6, "min_order_amount": 2000, "communication_rating": 3.8, "overall_rating": 4.0, "delivery_rating": 4.0, "quality_rating": 4.1, "price_rating": 3.9},
]

BRANDS = [
    {"name": "Pran", "description": "Pran Foods Bangladesh"},
    {"name": "Square", "description": "Square Consumer Products"},
    {"name": "ACI", "description": "ACI Limited"},
    {"name": "Rupchanda", "description": "Rupchanda Foods"},
    {"name": "Fresh", "description": "Fresh Food & Beverage"},
    {"name": "Teer", "description": "Teer Vegetable Oil"},
    {"name": "Pushup", "description": "Pushup Snacks"},
    {"name": "Danish", "description": "Danish Foods"},
    {"name": "Polar", "description": "Polar Ice Cream"},
    {"name": "Igloo", "description": "Igloo Ice Cream"},
    {"name": "Banglalink", "description": "Banglalink Digital"},
    {"name": "Grameenphone", "description": "Grameenphone Ltd"},
    {"name": "Unilever", "description": "Unilever Bangladesh"},
    {"name": "Colgate", "description": "Colgate-Palmolive"},
    {"name": "Meril", "description": "Meril Bangladesh"},
    {"name": "Parachute", "description": "Parachute Hair Oil"},
    {"name": "Nestle", "description": "Nestle Bangladesh"},
    {"name": "Banglafoods", "description": "Bangla Foods Ltd"},
    {"name": "Kazi", "description": "Kazi Foods"},
    {"name": "Sajeeb", "description": "Sajeeb Group"},
]

async def main():
    async with async_session() as db:
        # Seed brands
        res = await db.execute(select(Brand))
        existing = res.scalars().all()
        if not existing:
            for b in BRANDS:
                db.add(Brand(name=b["name"], description=b.get("description", ""), is_active=True))
            await db.commit()
            print(f"Seeded {len(BRANDS)} brands")
        else:
            print(f"{len(existing)} brands already exist")

        # Seed warehouses
        res_wh = await db.execute(select(Warehouse))
        existing_wh = res_wh.scalars().all()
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
        res = await db.execute(select(Vendor).where(Vendor.vendor_code.is_(None)))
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
        vendor_fields = {c.name for c in Vendor.__table__.columns}
        created = 0
        for v in VENDORS:
            res = await db.execute(select(Vendor).where(Vendor.vendor_code == v["vendor_code"]))
            if not res.scalar_one_or_none():
                db.add(Vendor(**{k: val for k, val in v.items() if k in vendor_fields}, is_active=True))
                created += 1
        if created > 0:
            await db.commit()
            print(f"Created {created} new vendors")

if __name__ == "__main__":
    asyncio.run(main())