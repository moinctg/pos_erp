from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")

    return user


ROLE_PERMISSIONS = {
    "admin": ["*"],
    "manager": [
        "product:*", "category:*", "inventory:*", "order:*", "purchase:*",
        "vendor:*", "report:*", "accounting:*", "pos:*", "member:*",
        "delivery:*", "company:*", "currency:*", "coupon:*", "budget:*",
        "tracking:*", "payment:*", "marketing:*", "dashboard:*", "setting:*",
        "subscription:*", "insight:*", "ecommerce:*", "edi:*", "crm:*",
    ],
    "inventory": [
        "product:read", "product:write", "product:import",
        "category:read", "category:write", "category:import",
        "product:delete", "category:delete",
        "inventory:*", "vendor:read", "purchase:read", "order:read",
    ],
    "accountant": [
        "product:read", "category:read", "vendor:read",
        "accounting:*", "report:*", "purchase:read", "order:read",
        "currency:read", "company:read", "budget:*", "payment:read",
    ],
    "cashier": [
        "product:read", "category:read", "member:read",
        "pos:*", "order:create", "order:read", "payment:create", "payment:read",
    ],
    "delivery": [
        "product:read", "category:read",
        "delivery:*", "order:read", "member:read",
    ],
    "member": [
        "product:read", "category:read",
        "pos:read", "pos:write", "order:read", "member:read",
    ],
}


def require_permission(permission: str):
    async def check_permission(current_user: User = Depends(get_current_user)) -> User:
        role = current_user.role.value
        perms = ROLE_PERMISSIONS.get(role, [])
        if "*" in perms:
            return current_user
        if permission in perms:
            return current_user
        for p in perms:
            if p.endswith(":*") and permission.startswith(p[:-1]):
                return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{role}' does not have permission: {permission}",
        )
    return check_permission
