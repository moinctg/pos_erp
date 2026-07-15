import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.core.database import engine, async_session_factory
from app.models import (
    user, product, category, vendor, order, inventory, purchase,
    member, accounting, company, currency, budget, payment, delivery,
    crm, subscription, tracking, edi, reports, settings as settings_mod,
    addresses, coupons, ecommerce
)
from sqlalchemy.orm import DeclarativeBase

Base = DeclarativeBase()

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

if __name__ == "__main__":
    asyncio.run(init_db())