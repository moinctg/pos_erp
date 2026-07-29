import asyncio
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import init_db
from app.models import *

async def run_seeds():
    # Import seed modules
    from scripts.seed_admin import main as seed_admin
    from scripts.seed_company_accounts import main as seed_company
    from scripts.seed_master_data import main as seed_master
    from scripts.seed_bd_products import main as seed_products
    from scripts.seed_members import main as seed_members
    
    print("Running seed scripts...")
    
    try:
        await seed_admin()
    except Exception as e:
        print(f"Admin seed: {e}")
    
    try:
        await seed_company()
    except Exception as e:
        print(f"Company seed: {e}")
    
    try:
        await seed_master()
    except Exception as e:
        print(f"Master data seed: {e}")
        import traceback
        traceback.print_exc()
    
    try:
        await seed_products()
    except Exception as e:
        print(f"Products seed: {e}")

    try:
        await seed_members()
    except Exception as e:
        print(f"Members seed: {e}")
        import traceback
        traceback.print_exc()

async def main():
    # Create database tables
    await init_db()
    print("Database tables created")
    
    # Run seed scripts
    await run_seeds()
    
    print("Initialization complete!")

if __name__ == "__main__":
    asyncio.run(main())