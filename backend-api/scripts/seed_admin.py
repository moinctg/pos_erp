import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select, func

from app.core.database import async_session_factory
from app.models.user import User, UserRole
from app.core.security import hash_password

ADMIN_USERNAME = "admin"
ADMIN_EMAIL = "admin@barakah.cloud"
ADMIN_FULL_NAME = "Super Administrator"
ADMIN_PASSWORD = "Admin@123"
ADMIN_PHONE = "+8801234567890"


async def main():
    async with async_session_factory() as db:
        existing = await db.execute(
            select(User).where(User.username == ADMIN_USERNAME)
        )
        if existing.scalar_one_or_none():
            print(f"Admin user '{ADMIN_USERNAME}' already exists, skipping.")
            return

        admin = User(
            username=ADMIN_USERNAME,
            email=ADMIN_EMAIL,
            full_name=ADMIN_FULL_NAME,
            hashed_password=hash_password(ADMIN_PASSWORD),
            phone=ADMIN_PHONE,
            role=UserRole.ADMIN,
            is_active=True,
            is_mfa_enabled=False,
        )

        db.add(admin)
        await db.commit()
        await db.refresh(admin)

        print(f"Seeded admin user:")
        print(f"  Username: {admin.username}")
        print(f"  Email: {admin.email}")
        print(f"  Name: {admin.full_name}")
        print(f"  Phone: {admin.phone}")
        print(f"  Role: {admin.role}")
        print(f"  Password: {ADMIN_PASSWORD}")


if __name__ == "__main__":
    print("Starting admin user seed...")
    asyncio.run(main())
