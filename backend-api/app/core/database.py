import logging
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import text

from app.core.config import settings

logger = logging.getLogger("pos_erp.db")

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
    pool_recycle=300,
    pool_timeout=30,
    connect_args={"timeout": 10, "command_timeout": 60},
)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()


async def get_db():
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def sync_columns():
    try:
        async with engine.begin() as conn:
            from sqlalchemy import inspect as sa_inspect
            from sqlalchemy import text as sa_text

            for table_name, table in Base.metadata.tables.items():
                existing = await conn.run_sync(lambda sync_conn: [c["name"] for c in sa_inspect(sync_conn).get_columns(table_name)])
                for col in table.columns:
                    if col.name not in existing:
                        col_type = col.type.compile(engine.dialect)
                        nullable = "NULL" if col.nullable else "NOT NULL"
                        default = ""
                        if col.default is not None:
                            if hasattr(col.default, "arg") and callable(col.default.arg):
                                continue
                            default_val = col.default.arg
                            if isinstance(default_val, str):
                                default = f"DEFAULT '{default_val}'"
                            elif default_val is not None:
                                default = f"DEFAULT {default_val}"
                        sql = f"ALTER TABLE {table_name} ADD COLUMN {col.name} {col_type} {nullable} {default}"
                        try:
                            await conn.execute(sa_text(sql))
                            logger.info(f"Added column {table_name}.{col.name}")
                        except Exception as e:
                            logger.warning(f"Could not add column {table_name}.{col.name}: {e}")
    except Exception as e:
        logger.warning(f"sync_columns skipped: {e}")


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await sync_columns()
    logger.info("Database initialized")
