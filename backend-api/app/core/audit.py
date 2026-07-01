from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit_log import AuditLog, AuditAction


async def log_audit(
    db: AsyncSession,
    action: AuditAction,
    resource_type: str,
    resource_id: str | None = None,
    details: str | None = None,
    user_id: str | None = None,
    username: str | None = None,
    request: Request | None = None,
):
    entry = AuditLog(
        user_id=user_id,
        username=username,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details,
        ip_address=request.client.host if request and request.client else None,
        user_agent=request.headers.get("user-agent") if request else None,
    )
    db.add(entry)
