import logging
from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

logger = logging.getLogger("pos_erp.db")

engine = create_async_engine(settings.DATABASE_URL, echo=False, pool_size=20, max_overflow=10)
async_session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def sync_columns(connection):
    type_map = {
        "String": lambda length: f"VARCHAR({length})" if length else "VARCHAR",
        "Text": lambda: "TEXT",
        "Boolean": lambda: "BOOLEAN",
        "Integer": lambda: "INTEGER",
        "Float": lambda: "DOUBLE PRECISION",
        "DateTime": lambda: "TIMESTAMPTZ",
    }

    for table_name, table in Base.metadata.tables.items():
        try:
            result = await connection.execute(text(
                f"SELECT column_name FROM information_schema.columns "
                f"WHERE table_name = '{table_name}'"
            ))
            existing_cols = {row[0] for row in result.fetchall()}
        except Exception:
            continue

        for col in table.columns:
            col_name = col.name
            if col_name in existing_cols:
                continue

            col_type = col.type
            type_str = "TEXT"
            type_cls_name = type(col_type).__name__
            if type_cls_name in type_map:
                factory = type_map[type_cls_name]
                if type_cls_name == "String":
                    type_str = factory(col_type.length)
                else:
                    type_str = factory()

            nullable = "NULL" if col.nullable else "NOT NULL DEFAULT ''"
            if not col.nullable:
                if type_cls_name in ("Integer", "Float"):
                    nullable = "NOT NULL DEFAULT 0"
                elif type_cls_name == "Boolean":
                    nullable = "NOT NULL DEFAULT false"
                elif type_cls_name == "DateTime":
                    nullable = "NULL"
                else:
                    nullable = "NOT NULL DEFAULT ''"

            try:
                await connection.execute(text(
                    f'ALTER TABLE {table_name} ADD COLUMN {col_name} {type_str} {nullable}'
                ))
                logger.info(f"Added missing column: {table_name}.{col_name} ({type_str})")
            except Exception as e:
                logger.warning(f"Could not add column {table_name}.{col_name}: {e}")


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.run_sync(sync_columns)
    logger.info("Database initialized and schema synced")
