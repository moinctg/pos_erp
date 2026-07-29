import asyncio
import os
import sys
import random
from datetime import datetime, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select

from app.core.database import async_session_factory
from app.models.member import Member, MembershipStatus, MemberCard
from app.models.user import User

MEMBERS = [
    {
        "full_name": "Abdur Rahman",
        "phone": "01711111111",
        "alt_phone": "01911111111",
        "email": "rahman@example.com",
        "nid_number": "1234567890",
        "gender": "male",
        "marital_status": "married",
        "blood_group": "A+",
        "occupation": "Businessman",
        "present_address": "123 Elephant Road, Dhaka",
        "division": "Dhaka",
        "district": "Dhaka",
        "nominee_name": "Fatima Rahman",
        "nominee_phone": "01711111112",
        "nominee_relation": "Spouse",
        "bkash_number": "01711111111",
        "status": "active",
        "credit_limit": 50000,
        "monthly_contribution": 5000,
        "loyalty_points": 1200,
    },
    {
        "full_name": "Shamima Akhter",
        "phone": "01722222222",
        "alt_phone": "",
        "email": "shamima@example.com",
        "nid_number": "2345678901",
        "gender": "female",
        "marital_status": "married",
        "blood_group": "B+",
        "occupation": "Teacher",
        "present_address": "45 Green Road, Dhaka",
        "division": "Dhaka",
        "district": "Dhaka",
        "nominee_name": "Kamal Hossain",
        "nominee_phone": "01722222223",
        "nominee_relation": "Spouse",
        "bkash_number": "01722222222",
        "status": "active",
        "credit_limit": 30000,
        "monthly_contribution": 3000,
        "loyalty_points": 800,
    },
    {
        "full_name": "Mizanur Rahman",
        "phone": "01733333333",
        "alt_phone": "01933333333",
        "email": "mizan@example.com",
        "nid_number": "3456789012",
        "gender": "male",
        "marital_status": "single",
        "blood_group": "O+",
        "occupation": "Government Officer",
        "present_address": "78 Agrabad, Chattogram",
        "division": "Chattogram",
        "district": "Chattogram",
        "nominee_name": "Ayesha Begum",
        "nominee_phone": "01733333334",
        "nominee_relation": "Mother",
        "bkash_number": "01733333333",
        "status": "active",
        "credit_limit": 40000,
        "monthly_contribution": 4000,
        "loyalty_points": 1500,
    },
    {
        "full_name": "Nasrin Sultana",
        "phone": "01744444444",
        "alt_phone": "",
        "email": "nasrin@example.com",
        "nid_number": "4567890123",
        "gender": "female",
        "marital_status": "married",
        "blood_group": "AB+",
        "occupation": "Doctor",
        "present_address": "12 Shirish Bitan, Sylhet",
        "division": "Sylhet",
        "district": "Sylhet",
        "nominee_name": "Rafiq Ahmed",
        "nominee_phone": "01744444445",
        "nominee_relation": "Spouse",
        "bkash_number": "01744444444",
        "status": "active",
        "credit_limit": 60000,
        "monthly_contribution": 6000,
        "loyalty_points": 2000,
    },
    {
        "full_name": "Shahidul Islam",
        "phone": "01755555555",
        "alt_phone": "01955555555",
        "email": "shahidul@example.com",
        "nid_number": "5678901234",
        "gender": "male",
        "marital_status": "married",
        "blood_group": "B-",
        "occupation": "Engineer",
        "present_address": "56 Boyra, Khulna",
        "division": "Khulna",
        "district": "Khulna",
        "nominee_name": "Jahanara Begum",
        "nominee_phone": "01755555556",
        "nominee_relation": "Spouse",
        "bkash_number": "01755555555",
        "status": "active",
        "credit_limit": 35000,
        "monthly_contribution": 3500,
        "loyalty_points": 950,
    },
    {
        "full_name": "Parveen Akhter",
        "phone": "01766666666",
        "alt_phone": "",
        "email": "parveen@example.com",
        "nid_number": "6789012345",
        "gender": "female",
        "marital_status": "widowed",
        "blood_group": "A-",
        "occupation": "Homemaker",
        "present_address": "34 Shologhar, Rajshahi",
        "division": "Rajshahi",
        "district": "Rajshahi",
        "nominee_name": "Sabbir Hossain",
        "nominee_phone": "01766666667",
        "nominee_relation": "Son",
        "bkash_number": "01766666666",
        "status": "active",
        "credit_limit": 20000,
        "monthly_contribution": 2000,
        "loyalty_points": 600,
    },
    {
        "full_name": "Rashed Karim",
        "phone": "01777777777",
        "alt_phone": "01977777777",
        "email": "rashed@example.com",
        "nid_number": "7890123456",
        "gender": "male",
        "marital_status": "single",
        "blood_group": "O-",
        "occupation": "Banker",
        "present_address": "90 Kadirgonj, Kushtia",
        "division": "Khulna",
        "district": "Kushtia",
        "nominee_name": "Karim Mia",
        "nominee_phone": "01777777778",
        "nominee_relation": "Father",
        "bkash_number": "01777777777",
        "status": "pending",
        "credit_limit": 25000,
        "monthly_contribution": 2500,
        "loyalty_points": 0,
    },
    {
        "full_name": "Jahanara Alam",
        "phone": "01788888888",
        "alt_phone": "",
        "email": "jahanara@example.com",
        "nid_number": "8901234567",
        "gender": "female",
        "marital_status": "married",
        "blood_group": "AB-",
        "occupation": "Nurse",
        "present_address": "23 Rangpur Sadar, Rangpur",
        "division": "Rangpur",
        "district": "Rangpur",
        "nominee_name": "Alam Mia",
        "nominee_phone": "01788888889",
        "nominee_relation": "Spouse",
        "bkash_number": "01788888888",
        "status": "active",
        "credit_limit": 15000,
        "monthly_contribution": 1500,
        "loyalty_points": 400,
    },
    {
        "full_name": "Didar Hossain",
        "phone": "01799999999",
        "alt_phone": "01999999999",
        "email": "didar@example.com",
        "nid_number": "9012345678",
        "gender": "male",
        "marital_status": "married",
        "blood_group": "A+",
        "occupation": "Shopkeeper",
        "present_address": "67 Mymensingh Road, Mymensingh",
        "division": "Mymensingh",
        "district": "Mymensingh",
        "nominee_name": "Shahida Begum",
        "nominee_phone": "01799999990",
        "nominee_relation": "Spouse",
        "bkash_number": "01799999999",
        "status": "active",
        "credit_limit": 10000,
        "monthly_contribution": 1000,
        "loyalty_points": 200,
    },
    {
        "full_name": "Tahmina Yasmin",
        "phone": "01800000000",
        "alt_phone": "",
        "email": "tahmina@example.com",
        "nid_number": "0123456789",
        "gender": "female",
        "marital_status": "divorced",
        "blood_group": "B+",
        "occupation": "Lawyer",
        "present_address": "89 Barisal City, Barisal",
        "division": "Barisal",
        "district": "Barisal",
        "nominee_name": "Yasmin Begum",
        "nominee_phone": "01800000001",
        "nominee_relation": "Mother",
        "bkash_number": "01800000000",
        "status": "suspended",
        "credit_limit": 45000,
        "monthly_contribution": 4500,
        "loyalty_points": 300,
    },
]


async def main():
    async with async_session_factory() as db:
        res = await db.execute(select(Member))
        existing = res.scalars().all()

        created = 0
        if not existing:
            res = await db.execute(select(User).limit(1))
            admin = res.scalar_one_or_none()

            for i, m in enumerate(MEMBERS, start=1):
                member_id = f"MEM-{i:04d}"
                membership_number = f"BCCM-MEM-{i:04d}"

                member = Member(
                    member_id=member_id,
                    membership_number=membership_number,
                    full_name=m["full_name"],
                    phone=m["phone"],
                    alt_phone=m.get("alt_phone") or None,
                    email=m.get("email"),
                    nid_number=m.get("nid_number"),
                    gender=m.get("gender"),
                    marital_status=m.get("marital_status"),
                    blood_group=m.get("blood_group"),
                    occupation=m.get("occupation"),
                    present_address=m.get("present_address"),
                    division=m.get("division"),
                    district=m.get("district"),
                    nominee_name=m.get("nominee_name"),
                    nominee_phone=m.get("nominee_phone"),
                    nominee_relation=m.get("nominee_relation"),
                    bkash_number=m.get("bkash_number"),
                    status=MembershipStatus(m.get("status", "pending")),
                    credit_limit=m.get("credit_limit", 0),
                    monthly_contribution=m.get("monthly_contribution", 0),
                    loyalty_points=m.get("loyalty_points", 0),
                    approved_by=admin.id if admin else None,
                    approved_at=datetime.now(timezone.utc) if m.get("status") == "active" else None,
                )
                db.add(member)
                created += 1

            await db.commit()
            print(f"Seeded {created} members")
        else:
            print(f"{len(existing)} members already exist, skipping member creation.")

        # Create member cards for members without cards
        res = await db.execute(select(Member))
        all_members = res.scalars().all()
        card_count = 0
        for m in all_members:
            existing_card = await db.execute(
                select(MemberCard).where(MemberCard.member_id == m.id)
            )
            if not existing_card.scalar_one_or_none():
                db.add(MemberCard(
                    member_id=m.id,
                    card_number=f"CRD-{m.member_id}",
                    qr_code_data=f"member:{m.member_id}",
                ))
                card_count += 1
        if card_count:
            await db.commit()
            print(f"Created {card_count} member cards")


if __name__ == "__main__":
    asyncio.run(main())
