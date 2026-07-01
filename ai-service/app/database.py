from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

from app.config import settings

engine = create_engine(settings.DATABASE_URL, poolclass=NullPool, echo=False)
SessionLocal = sessionmaker(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def fetch_dict(cursor):
    if cursor is None:
        return []
    columns = cursor.keys()
    return [dict(zip(columns, row)) for row in cursor.fetchall()]
