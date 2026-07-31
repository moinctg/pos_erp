"""Migrate PostgreSQL enum labels to match Python enum .value (lowercase)."""
import asyncio
import enum
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy import text
from app.core.config import settings
from app.core.database import Base
import app.models  # noqa: F401  (register all models)
from sqlalchemy import Enum as SAEnum

engine = create_async_engine(settings.DATABASE_URL, echo=False)
Session = async_sessionmaker(engine, expire_on_commit=False)


def collect_enum_columns():
    """Map enum type name -> set of (label, expected_value) pairs from model columns."""
    mapping = {}
    for table in Base.metadata.sorted_tables:
        for col in table.columns:
            typ = col.type
            if isinstance(typ, SAEnum) and typ.enum_class is not None:
                enum_class = typ.enum_class
                for member in enum_class:
                    expected = member.value
                    mapping.setdefault(typ.name, {})[member.name] = expected
    return mapping


async def get_db_enum_labels(session, type_name):
    rows = await session.execute(
        text("""
            SELECT enumlabel FROM pg_enum e
            JOIN pg_type t ON e.enumtypid = t.oid
            WHERE t.typname = :t ORDER BY e.enumsortorder
        """),
        {"t": type_name},
    )
    return [r[0] for r in rows.fetchall()]


async def main():
    model_map = collect_enum_columns()
    async with Session() as session:
        db_types = await session.execute(
            text("""
                SELECT DISTINCT t.typname FROM pg_type t
                JOIN pg_enum e ON e.enumtypid = t.oid
            """)
        )
        db_names = [r[0] for r in db_types.fetchall()]

        total_renames = 0
        for db_name in db_names:
            labels = await get_db_enum_labels(session, db_name)
            expected_map = model_map.get(db_name)
            for label in labels:
                expected = None
                if expected_map:
                    expected = expected_map.get(label) or expected_map.get(label.lower())
                if expected is None:
                    continue
                if expected == label:
                    continue
                print(f"RENAME {db_name}.{label} -> {expected}")
                await session.execute(
                    text(f'ALTER TYPE "{db_name}" RENAME VALUE \'{label}\' TO \'{expected}\'')
                )
                total_renames += 1
        print(f"Total renames: {total_renames}")
        await session.commit()


if __name__ == "__main__":
    asyncio.run(main())
