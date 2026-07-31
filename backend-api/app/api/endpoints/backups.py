import logging

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import log_audit
from app.core.database import get_db
from app.core.deps import require_permission
from app.models.audit_log import AuditAction
from app.models.user import User
from app.services import backup_service

logger = logging.getLogger("pos_erp.backup")

router = APIRouter(prefix="/backups", tags=["Backups"])


class BackupCreate(BaseModel):
    scope: str = "full"
    reason: str = "manual"


class BackupRestore(BaseModel):
    filename: str


def _safe_filename(name: str) -> str:
    name = name.replace("\\", "/").split("/")[-1]
    if not name.startswith("pos_erp_") or name in (".", ".."):
        raise HTTPException(status_code=400, detail="Invalid backup filename")
    return name


@router.get("")
async def list_backups(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:read")),
):
    backups = backup_service.list_backups()
    await log_audit(
        db, AuditAction.OTHER, "backup", details="Listed backups",
        user_id=str(current_user.id), username=current_user.username,
    )
    return backups


@router.get("/status")
async def backup_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:read")),
):
    return backup_service.get_backup_status()


@router.post("", status_code=201)
async def create_backup(
    data: BackupCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:write")),
):
    try:
        info = await backup_service.create_backup(
            scope=data.scope,
            reason=data.reason,
            created_by=current_user.username,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error(f"Backup creation failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Backup failed: {exc}")

    await log_audit(
        db, AuditAction.EXPORT, "backup", resource_id=info["name"],
        details=f"Created {data.scope} backup ({info['size']} bytes)",
        user_id=str(current_user.id), username=current_user.username,
    )
    return info


@router.post("/restore")
async def restore_backup(
    data: BackupRestore,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:restore")),
):
    filename = _safe_filename(data.filename)
    try:
        result = await backup_service.restore_backup(filename)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        logger.error(f"Backup restore failed: {exc}")
        raise HTTPException(status_code=500, detail=f"Restore failed: {exc}")

    await log_audit(
        db, AuditAction.IMPORT, "backup", resource_id=filename,
        details="Restored database from backup",
        user_id=str(current_user.id), username=current_user.username,
    )
    return result


@router.post("/cleanup")
async def cleanup_backups(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:delete")),
):
    removed = await backup_service.cleanup_old_backups_async()
    await log_audit(
        db, AuditAction.DELETE, "backup",
        details=f"Retention cleanup removed {removed} old backup(s)",
        user_id=str(current_user.id), username=current_user.username,
    )
    return {"message": f"Removed {removed} old backup(s)"}


@router.delete("/{name}")
async def delete_backup(
    name: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:delete")),
):
    filename = _safe_filename(name)
    if not backup_service.delete_backup(filename):
        raise HTTPException(status_code=404, detail="Backup not found")
    await log_audit(
        db, AuditAction.DELETE, "backup", resource_id=filename,
        details="Deleted backup file",
        user_id=str(current_user.id), username=current_user.username,
    )
    return {"message": f"Backup '{filename}' deleted"}


@router.get("/{name}/download")
async def download_backup(
    name: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("backup:read")),
):
    filename = _safe_filename(name)
    path = backup_service.get_backup_dir() / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="Backup not found")
    return FileResponse(str(path), filename=filename)
