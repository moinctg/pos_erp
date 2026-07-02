from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.settings import SystemSetting, POSPrinterConfig
from app.models.user import User

router = APIRouter(prefix="/settings", tags=["Settings"])


class SettingCreate(BaseModel):
    key: str
    value: str
    value_type: str = "string"
    group: str = "general"
    label: Optional[str] = None
    description: Optional[str] = None
    is_encrypted: bool = False


class SettingUpdate(BaseModel):
    value: Optional[str] = None
    value_type: Optional[str] = None
    group: Optional[str] = None
    label: Optional[str] = None
    description: Optional[str] = None


class PrinterConfigCreate(BaseModel):
    name: str
    interface: str = "usb"
    port: Optional[str] = None
    ip_address: Optional[str] = None
    paper_width: int = 80
    character_per_line: int = 42
    is_default: bool = False


class PrinterConfigUpdate(BaseModel):
    name: Optional[str] = None
    interface: Optional[str] = None
    port: Optional[str] = None
    ip_address: Optional[str] = None
    paper_width: Optional[int] = None
    character_per_line: Optional[int] = None
    is_default: Optional[bool] = None
    is_active: Optional[bool] = None


@router.get("/")
async def list_settings(
    group: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(SystemSetting)
    if group:
        query = query.where(SystemSetting.group == group)
    result = await db.execute(query.order_by(SystemSetting.group, SystemSetting.key))
    settings = []
    for s in result.scalars().all():
        settings.append({
            "id": str(s.id),
            "key": s.key,
            "value": s.value,
            "value_type": s.value_type,
            "group": s.group,
            "label": s.label,
            "description": s.description,
            "is_encrypted": s.is_encrypted,
        })
    return settings


@router.get("/groups")
async def get_setting_groups(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from sqlalchemy import func
    result = await db.execute(
        select(SystemSetting.group, func.count(SystemSetting.id))
        .group_by(SystemSetting.group)
        .order_by(SystemSetting.group)
    )
    return [{"group": row[0], "count": row[1]} for row in result.all()]


@router.put("/{key}")
async def update_setting(
    key: str,
    data: SettingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(SystemSetting).where(SystemSetting.key == key))
    setting = result.scalar_one_or_none()
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")

    update_data = data.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(setting, k, v)

    await db.flush()
    await db.refresh(setting)
    return {
        "id": str(setting.id),
        "key": setting.key,
        "value": setting.value,
        "value_type": setting.value_type,
        "group": setting.group,
    }


@router.post("/", status_code=201)
async def create_setting(
    data: SettingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = await db.execute(select(SystemSetting).where(SystemSetting.key == data.key))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Setting key already exists")

    setting = SystemSetting(**data.model_dump())
    db.add(setting)
    await db.flush()
    await db.refresh(setting)
    return {
        "id": str(setting.id),
        "key": setting.key,
        "value": setting.value,
        "group": setting.group,
    }


@router.get("/printers")
async def list_printers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(POSPrinterConfig).where(POSPrinterConfig.is_active == True)
        .order_by(POSPrinterConfig.name)
    )
    printers = []
    for p in result.scalars().all():
        printers.append({
            "id": str(p.id),
            "name": p.name,
            "interface": p.interface,
            "port": p.port,
            "ip_address": p.ip_address,
            "paper_width": p.paper_width,
            "character_per_line": p.character_per_line,
            "is_default": p.is_default,
        })
    return printers


@router.post("/printers", status_code=201)
async def create_printer(
    data: PrinterConfigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if data.is_default:
        existing_default = await db.execute(
            select(POSPrinterConfig).where(POSPrinterConfig.is_default == True)
        )
        for p in existing_default.scalars().all():
            p.is_default = False

    printer = POSPrinterConfig(**data.model_dump())
    db.add(printer)
    await db.flush()
    await db.refresh(printer)
    return {
        "id": str(printer.id),
        "name": printer.name,
        "interface": printer.interface,
        "is_default": printer.is_default,
    }


@router.put("/printers/{printer_id}")
async def update_printer(
    printer_id: str,
    data: PrinterConfigUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from uuid import UUID
    result = await db.execute(select(POSPrinterConfig).where(POSPrinterConfig.id == UUID(printer_id)))
    printer = result.scalar_one_or_none()
    if not printer:
        raise HTTPException(status_code=404, detail="Printer not found")

    if data.is_default:
        existing_default = await db.execute(
            select(POSPrinterConfig).where(
                POSPrinterConfig.is_default == True,
                POSPrinterConfig.id != UUID(printer_id),
            )
        )
        for p in existing_default.scalars().all():
            p.is_default = False

    update_data = data.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(printer, k, v)

    await db.flush()
    await db.refresh(printer)
    return {"id": str(printer.id), "name": printer.name, "is_default": printer.is_default}


@router.delete("/printers/{printer_id}")
async def delete_printer(
    printer_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from uuid import UUID
    result = await db.execute(select(POSPrinterConfig).where(POSPrinterConfig.id == UUID(printer_id)))
    printer = result.scalar_one_or_none()
    if not printer:
        raise HTTPException(status_code=404, detail="Printer not found")
    printer.is_active = False
    await db.flush()
    return {"message": "Printer deleted"}
