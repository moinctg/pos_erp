import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select, func

from app.core.database import async_session_factory
from app.models.company import Company
from app.models.accounting import Account, AccountType

DEFAULT_ACCOUNTS = [
    {"code": "1000", "name": "Cash", "type": "asset"},
    {"code": "1100", "name": "Bank Account", "type": "asset"},
    {"code": "1200", "name": "Accounts Receivable", "type": "asset"},
    {"code": "1300", "name": "Inventory", "type": "asset"},
    {"code": "1400", "name": "Fixed Assets", "type": "asset"},
    {"code": "2000", "name": "Accounts Payable", "type": "liability"},
    {"code": "2100", "name": "Member Deposits", "type": "liability"},
    {"code": "2200", "name": "Due to Vendors", "type": "liability"},
    {"code": "3000", "name": "Owner's Equity", "type": "equity"},
    {"code": "3100", "name": "Retained Earnings", "type": "equity"},
    {"code": "4000", "name": "Sales Revenue", "type": "revenue"},
    {"code": "4100", "name": "Service Income", "type": "revenue"},
    {"code": "5000", "name": "Cost of Goods Sold", "type": "expense"},
    {"code": "5100", "name": "Salaries & Wages", "type": "expense"},
    {"code": "5200", "name": "Rent & Utilities", "type": "expense"},
    {"code": "5300", "name": "Office Expenses", "type": "expense"},
    {"code": "5400", "name": "Marketing", "type": "expense"},
]

COMPANY = {
    "code": "BCCM",
    "name": "Barakah Consumers Cloud Mart",
    "name_bn": "বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট",
    "legal_name": "Barakah Consumers Cloud Mart",
    "legal_name_bn": "বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট",
    "address": "Parade Maidan East Side, Taksah Mia Jame Mosjid, Chowkbazar, Chattogram",
    "address_bn": "প্যারেড ময়দান পূর্ব পাশে, টাকশাহ মিয়া জামে মসজিদ সংলগ্ন, চকবাজার, চট্টগ্রাম",
    "phone": "+8801234567890",
    "mobile": "+8801234567890",
    "email": "info@barakah.cloud",
    "website": "https://barakah.cloud",
    "currency": "BDT",
    "tax_id": "BIN-123456",
    "bin": "BIN-123456",
    "pos_receipt_header": "Barakah Consumers Cloud Mart\nপ্যারেড ময়দান পূর্ব পাশে, চকবাজার, চট্টগ্রাম\nTel: +8801234567890",
    "pos_receipt_footer": "Thank you for shopping with us!\nধন্যবাদ!\nwww.barakah.cloud",
    "barcode_format": "CODE128",
}


async def main():
    async with async_session_factory() as db:
        created = []

        existing_company = await db.execute(select(Company).where(Company.code == COMPANY["code"]))
        if not existing_company.scalar_one_or_none():
            company = Company(**COMPANY)
            db.add(company)
            created.append("company (BCCM)")
        else:
            print("Company already exists, skipping.")

        existing_accounts = (await db.execute(select(func.count(Account.id)))).scalar() or 0
        if existing_accounts == 0:
            for acc in DEFAULT_ACCOUNTS:
                db.add(Account(
                    code=acc["code"],
                    name=acc["name"],
                    account_type=AccountType(acc["type"]),
                ))
            created.append(f"{len(DEFAULT_ACCOUNTS)} default accounts")
        else:
            print(f"{existing_accounts} accounts already exist, skipping.")

        await db.commit()

        if created:
            print("Seeded: " + ", ".join(created))
        else:
            print("Nothing to seed (company + accounts already present).")


if __name__ == "__main__":
    asyncio.run(main())
