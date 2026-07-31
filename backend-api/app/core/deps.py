from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User
from app.models.role import RolePermission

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
        "subscription:*", "insight:*", "ecommerce:*", "edi:*", "crm:*", "hr:*", "promotion:*",
        "backup:*",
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


def _check_permission(permission: str, perms: list[str]) -> bool:
    if "*" in perms:
        return True
    if permission in perms:
        return True
    for p in perms:
        if p.endswith(":*") and permission.startswith(p[:-1]):
            return True
    return False


async def get_db_permissions(role: str, db: AsyncSession) -> list[str]:
    try:
        result = await db.execute(select(RolePermission).where(RolePermission.role == role))
        rp = result.scalar_one_or_none()
        if rp:
            perms_dict = rp.permissions
            expanded = []
            for module, actions in perms_dict.items():
                if actions == ["*"]:
                    expanded.append(f"{module}:*")
                else:
                    for action in actions:
                        expanded.append(f"{module}:{action}")
            if expanded:
                return expanded
    except Exception:
        pass
    return []


def require_permission(permission: str):
    async def check_permission(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        role = current_user.role.value

        db_perms = await get_db_permissions(role, db)
        if db_perms:
            if _check_permission(permission, db_perms):
                return current_user
        else:
            perms = ROLE_PERMISSIONS.get(role, [])
            if _check_permission(permission, perms):
                return current_user

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{role}' does not have permission: {permission}",
        )
    return check_permission
