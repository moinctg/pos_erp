import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime
from sqlalchemy.dialects.postgresql import UUID, JSONB

from app.core.database import Base


AVAILABLE_MODULES = {
    "dashboard": ["view", "export"],
    "pos": ["read", "write", "delete"],
    "products": ["read", "write", "delete", "import", "export"],
    "categories": ["read", "write", "delete", "import"],
    "inventory": ["read", "write", "delete", "transfer", "adjust"],
    "vendors": ["read", "write", "delete"],
    "purchases": ["read", "write", "delete", "approve", "receive", "cancel"],
    "orders": ["read", "write", "delete", "cancel", "refund"],
    "delivery": ["read", "write", "delete", "assign"],
    "members": ["read", "write", "delete", "approve", "points", "credit"],
    "accounting": ["read", "write", "delete"],
    "reports": ["read", "export"],
    "users": ["read", "write", "delete"],
    "settings": ["read", "write"],
    "crm": ["read", "write", "delete"],
    "marketing": ["read", "write", "delete"],
    "coupons": ["read", "write", "delete"],
    "subscriptions": ["read", "write", "delete"],
    "budgets": ["read", "write", "delete"],
    "currency": ["read", "write"],
    "companies": ["read", "write", "delete"],
    "insights": ["read"],
    "edi": ["read", "write", "delete"],
    "tracking": ["read", "write"],
    "payments": ["read", "write", "refund"],
    "permissions": ["read", "write"],
    "ecommerce": ["read", "write"],
    "hr": ["read", "write", "delete"],
    "promotions": ["read", "write", "delete"],
    "backup": ["read", "write", "restore", "delete"],
}


class RolePermission(Base):
    __tablename__ = "role_permissions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    role = Column(String(50), nullable=False, unique=True, index=True)
    permissions = Column(JSONB, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


def get_default_permissions(role: str) -> dict:
    defaults = {
        "admin": {m: a for m, a in AVAILABLE_MODULES.items()},
        "manager": {m: a for m, a in AVAILABLE_MODULES.items() if m not in ("permissions", "companies", "soc2")},
        "inventory": {"products": ["read", "write"], "categories": ["read", "write"], "inventory": ["read", "write", "transfer", "adjust"], "vendors": ["read"], "purchases": ["read"], "orders": ["read"]},
        "accountant": {"products": ["read"], "categories": ["read"], "vendors": ["read"], "accounting": ["read", "write"], "reports": ["read", "export"], "purchases": ["read"], "orders": ["read"], "payments": ["read"]},
        "cashier": {"products": ["read"], "categories": ["read"], "members": ["read"], "pos": ["read", "write"], "orders": ["read", "write"], "payments": ["read", "write"]},
        "delivery": {"products": ["read"], "categories": ["read"], "delivery": ["read", "write"], "orders": ["read"], "members": ["read"]},
        "member": {"products": ["read"], "categories": ["read"], "pos": ["read", "write"], "orders": ["read"], "members": ["read"]},
    }
    return defaults.get(role, {})
