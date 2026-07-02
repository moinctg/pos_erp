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
        "product:create", "product:read", "product:update", "product:import",
        "category:create", "category:read", "category:update", "category:import",
        "inventory:*", "order:*", "purchase:*", "vendor:*", "report:*",
    ],
    "inventory": [
        "product:read", "product:create", "product:update", "product:import",
        "category:read", "category:import",
        "inventory:*",
    ],
    "accountant": [
        "product:read", "category:read",
        "accounting:*", "report:*",
    ],
    "cashier": [
        "product:read", "category:read",
        "pos:*", "order:create", "order:read",
    ],
    "delivery": [
        "product:read", "category:read",
        "delivery:*", "order:read",
    ],
}


def require_permission(permission: str):
    async def check_permission(current_user: User = Depends(get_current_user)) -> User:
        role = current_user.role.value
        perms = ROLE_PERMISSIONS.get(role, [])
        if "*" in perms or permission in perms:
            return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{role}' does not have permission: {permission}",
        )
    return check_permission
