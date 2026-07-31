from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.deps import get_current_user, require_permission
from app.models.user import User
from app.models.role import RolePermission, AVAILABLE_MODULES, get_default_permissions

router = APIRouter(prefix="/permissions", tags=["Permissions"])


@router.get("/modules")
async def list_modules():
    return [{"module": m, "actions": a} for m, a in AVAILABLE_MODULES.items()]


@router.get("/roles")
async def list_roles(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(RolePermission).order_by(RolePermission.role))
    roles = result.scalars().all()
    result_map = {}
    for rp in roles:
        result_map[rp.role] = rp.permissions
    return result_map


@router.get("/roles/{role}")
async def get_role_permissions(role: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(RolePermission).where(RolePermission.role == role))
    rp = result.scalar_one_or_none()
    if rp:
        return {rp.role: rp.permissions}
    return {role: get_default_permissions(role)}


@router.put("/roles/{role}")
async def set_role_permissions(
    role: str,
    permissions: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("permissions:write")),
):
    result = await db.execute(select(RolePermission).where(RolePermission.role == role))
    rp = result.scalar_one_or_none()
    if not rp:
        rp = RolePermission(role=role)
        db.add(rp)
    sanitized = {}
    for module, actions in permissions.items():
        if module in AVAILABLE_MODULES:
            valid = [a for a in actions if a in AVAILABLE_MODULES[module]] if actions != ["*"] else ["*"]
            if valid:
                sanitized[module] = valid
    rp.permissions = sanitized
    await db.flush()
    return {"message": f"Permissions updated for role '{role}'"}


@router.delete("/roles/{role}")
async def reset_role_permissions(
    role: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("permissions:write")),
):
    result = await db.execute(select(RolePermission).where(RolePermission.role == role))
    rp = result.scalar_one_or_none()
    if rp:
        await db.delete(rp)
        await db.flush()
    return {"message": f"Permissions reset to defaults for role '{role}'"}
