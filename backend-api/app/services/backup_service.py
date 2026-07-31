import asyncio
import gzip
import json
import logging
import os
import shutil
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import unquote, urlparse

from app.core.config import settings
from app.core.database import Base, engine

logger = logging.getLogger("pos_erp.backup")

# POS ERP core + eCommerce tables live in the same PostgreSQL database. A "full"
# backup covers every table (both systems). Scoped backups ("pos" / "ecommerce")
# dump the tables most relevant to each system.
SCOPE_TABLES = {
    "pos": [
        "users", "role_permissions", "oauth_connections", "audit_logs",
        "members", "member_family", "member_contributions", "member_cards",
        "member_points_logs", "member_credit_logs",
        "categories", "subcategories", "brands", "units", "products",
        "product_variants", "product_boms", "product_uoms",
        "warehouses", "inventory", "batches", "serial_numbers", "stock_movements",
        "vendors", "vendor_products",
        "purchase_orders", "purchase_order_items", "purchase_receipts",
        "orders", "order_items",
        "pos_sessions", "pos_payments", "pos_invoices",
        "accounts", "journal_entries", "journal_lines", "fiscal_years",
        "accounting_periods", "tax_rates",
        "payment_transactions",
        "coupons", "promotions", "promotion_products", "promotion_categories", "tiered_pricing",
        "budgets", "budget_scenarios", "companies", "inter_company_transactions",
        "fx_rates", "system_settings", "pos_printer_configs",
        "monthly_obligations", "loyalty_transactions",
        "delivery_zones", "delivery_status_logs", "delivery_tracking",
        "recurring_orders", "recurring_order_history",
        "documents", "edi_documents", "notifications", "campaigns", "drip_campaigns",
    ],
    "ecommerce": [
        "wishlists", "product_reviews", "products", "categories", "brands", "units",
        "members", "member_cards", "member_points_logs", "member_credit_logs",
        "orders", "order_items", "payment_transactions",
        "shipping_addresses", "notifications", "coupons", "promotions",
        "promotion_products", "promotion_categories", "tiered_pricing",
        "recurring_orders", "recurring_order_history",
        "documents", "system_settings", "audit_logs",
    ],
}

ALLOWED_SCOPES = ("full", "pos", "ecommerce")

_state = {
    "last_backup": None,
    "last_attempt": None,
    "last_cleanup": None,
    "mutation_count": 0,
    "last_mutation": None,
    "lock": asyncio.Lock(),
}


# ─────────────────────────────────────────────────────────────────────────────
# Paths & tooling
# ─────────────────────────────────────────────────────────────────────────────

def get_backup_dir() -> Path:
    path = Path(settings.BACKUP_PATH).expanduser()
    if not path.is_absolute():
        path = Path(os.getcwd()) / path
    path = path.resolve()
    path.mkdir(parents=True, exist_ok=True)
    return path


def _parse_db_url(url: str) -> dict:
    parsed = urlparse(url)
    db = (parsed.path or "/pos_erp").lstrip("/")
    return {
        "user": unquote(parsed.username or "postgres"),
        "password": unquote(parsed.password or ""),
        "host": parsed.hostname or "localhost",
        "port": parsed.port or 5432,
        "db": db,
    }


def _pg_env() -> dict:
    info = _parse_db_url(settings.DATABASE_URL)
    env = dict(os.environ)
    env.update({
        "PGHOST": info["host"],
        "PGPORT": str(info["port"]),
        "PGUSER": info["user"],
        "PGPASSWORD": info["password"],
        "PGDATABASE": info["db"],
    })
    return env


def pg_tools_available() -> bool:
    if not settings.BACKUP_VERIFY_PG_TOOLS:
        return True
    return shutil.which("pg_dump") is not None and shutil.which("pg_restore") is not None


# ─────────────────────────────────────────────────────────────────────────────
# State / scheduler helpers
# ─────────────────────────────────────────────────────────────────────────────

def notify_mutation() -> None:
    _state["mutation_count"] += 1
    _state["last_mutation"] = datetime.now(timezone.utc)


async def _mark_attempt(success: bool, scope: str, reason: str, filename: str | None = None) -> None:
    now = datetime.now(timezone.utc)
    _state["last_attempt"] = now
    if success:
        _state["last_backup"] = now
    logger.info(f"Backup attempt: scope={scope} reason={reason} success={success} file={filename}")


# ─────────────────────────────────────────────────────────────────────────────
# Backup creation
# ─────────────────────────────────────────────────────────────────────────────

def _timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")


def _backup_filename(scope: str, ext: str) -> str:
    return f"pos_erp_{scope}_backup_{_timestamp()}.{ext}"


def _write_meta(path: Path, meta: dict) -> None:
    meta_path = path.with_suffix(path.suffix + ".meta.json")
    meta_path.write_text(json.dumps(meta, default=str, indent=2), encoding="utf-8")


def _read_meta(path: Path) -> dict | None:
    meta_path = path.with_suffix(path.suffix + ".meta.json")
    if not meta_path.exists():
        return None
    try:
        return json.loads(meta_path.read_text(encoding="utf-8"))
    except Exception:
        return None


async def _pg_dump_backup(scope: str, reason: str, created_by: str | None) -> str:
    """Full PostgreSQL custom-format dump. Most reliable + restoreable."""
    filename = _backup_filename(scope, "dump")
    path = get_backup_dir() / filename

    cmd = ["pg_dump", "--format=custom", "--compress=6", "--no-owner", "--no-privileges"]
    if scope in SCOPE_TABLES:
        for table in SCOPE_TABLES[scope]:
            cmd += ["--table", table]

    with open(path, "wb") as out:
        proc = await asyncio.to_thread(
            subprocess.run,
            cmd,
            env=_pg_env(),
            stdout=out,
            stderr=subprocess.PIPE,
            timeout=1800,
        )
    if proc.returncode != 0:
        try:
            path.unlink()
        except OSError:
            pass
        err = (proc.stderr or b"").decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"pg_dump failed: {err}")

    _write_meta(path, {
        "file": filename,
        "scope": scope,
        "reason": reason,
        "created_by": created_by,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "size": path.stat().st_size,
        "format": "pg_dump",
    })
    return filename


async def _json_backup(scope: str, reason: str, created_by: str | None) -> str:
    """Pure-python fallback (no pg_dump). Dumps each table to a gzipped JSON file."""
    tables = list(Base.metadata.tables.keys())
    if scope in SCOPE_TABLES:
        keep = set(SCOPE_TABLES[scope])
        tables = [t for t in tables if t in keep]

    payload = {
        "scope": scope,
        "reason": reason,
        "created_by": created_by,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "format": "json",
        "tables": {},
    }

    async with engine.connect() as conn:
        for table in sorted(tables):
            try:
                result = await conn.exec_driver_sql(f'SELECT * FROM "{table}"')
                cols = list(result.keys())
                rows = [dict(zip(cols, row)) for row in result.fetchall()]
                payload["tables"][table] = rows
            except Exception as exc:
                logger.warning(f"JSON backup skipped table {table}: {exc}")

    filename = _backup_filename(scope, "json.gz")
    path = get_backup_dir() / filename
    raw = json.dumps(payload, default=str, ensure_ascii=False)
    with gzip.open(path, "wt", encoding="utf-8") as fh:
        fh.write(raw)
    return filename


async def create_backup(scope: str = "full", reason: str = "manual", created_by: str | None = None) -> dict:
    if scope not in ALLOWED_SCOPES:
        raise ValueError(f"Invalid backup scope '{scope}'. Allowed: {ALLOWED_SCOPES}")

    async with _state["lock"]:
        filename = None
        try:
            if pg_tools_available():
                filename = await _pg_dump_backup(scope, reason, created_by)
            else:
                filename = await _json_backup(scope, reason, created_by)
            await _mark_attempt(True, scope, reason, filename)
            return backup_info(get_backup_dir() / filename)
        except Exception:
            await _mark_attempt(False, scope, reason, filename)
            raise


# ─────────────────────────────────────────────────────────────────────────────
# Listing / info
# ─────────────────────────────────────────────────────────────────────────────

def _backup_files() -> list[Path]:
    return sorted(
        (p for p in get_backup_dir().iterdir()
         if p.is_file() and not p.name.endswith(".meta.json")),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )


def backup_info(path: Path) -> dict:
    stat = path.stat()
    meta = _read_meta(path)
    parts = path.name.split("_backup_")
    scope = "full"
    reason = "manual"
    if parts:
        scope = parts[0].replace("pos_erp_", "") or "full"
    created_at = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat()
    if meta:
        scope = meta.get("scope", scope)
        reason = meta.get("reason", reason)
        created_at = meta.get("created_at", created_at)
    return {
        "name": path.name,
        "path": str(path),
        "size": stat.st_size,
        "created_at": created_at,
        "scope": scope,
        "reason": reason,
        "created_by": meta.get("created_by") if meta else None,
        "format": meta.get("format") if meta else ("pg_dump" if path.suffix == ".dump" else "json"),
    }


def list_backups() -> list[dict]:
    return [backup_info(p) for p in _backup_files()]


def get_backup_status() -> dict:
    files = _backup_files()
    total_size = sum(p.stat().st_size for p in files)
    last = None
    if files:
        last = backup_info(files[0])
    return {
        "enabled": settings.BACKUP_ENABLED,
        "backup_path": str(get_backup_dir()),
        "interval_hours": settings.BACKUP_INTERVAL_HOURS,
        "on_mutation": settings.BACKUP_ON_MUTATION,
        "mutation_debounce_minutes": settings.BACKUP_MUTATION_DEBOUNCE_MINUTES,
        "retention_days": settings.BACKUP_RETENTION_DAYS,
        "auto_cleanup": settings.BACKUP_AUTO_CLEANUP,
        "pg_tools_available": pg_tools_available(),
        "database_url": settings.DATABASE_URL.split("@")[-1].split("/")[-1] or "pos_erp",
        "count": len(files),
        "total_size": total_size,
        "last_backup": _state["last_backup"].isoformat() if _state["last_backup"] else None,
        "last_backup_info": last,
        "last_mutation": _state["last_mutation"].isoformat() if _state["last_mutation"] else None,
        "mutation_count": _state["mutation_count"],
    }


# ─────────────────────────────────────────────────────────────────────────────
# Deletion / restore / retention
# ─────────────────────────────────────────────────────────────────────────────

def delete_backup(name: str) -> bool:
    dir_path = get_backup_dir()
    target = (dir_path / name).resolve()
    if not str(target).startswith(str(dir_path.resolve())) or not target.exists():
        return False
    if not target.name.startswith("pos_erp_"):
        return False
    target.unlink()
    meta = target.with_suffix(target.suffix + ".meta.json")
    if meta.exists():
        meta.unlink()
    return True


async def restore_backup(name: str) -> dict:
    dir_path = get_backup_dir()
    target = (dir_path / name).resolve()
    if not str(target).startswith(str(dir_path.resolve())) or not target.exists():
        raise FileNotFoundError(f"Backup '{name}' not found")

    if target.suffix != ".dump":
        raise RuntimeError(
            "Only pg_dump (.dump) backups can be restored automatically. "
            "JSON fallback backups are for archival/download only."
        )

    async with _state["lock"]:
        cmd = ["pg_restore", "--clean", "--if-exists", "--no-owner", "--no-privileges", "--exit-on-error"]
        proc = await asyncio.to_thread(
            subprocess.run,
            cmd + [str(target)],
            env=_pg_env(),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=3600,
        )
        if proc.returncode != 0:
            err = (proc.stderr or b"").decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"pg_restore failed: {err}")
        return {"message": f"Backup '{name}' restored", "filename": name}


def cleanup_old_backups() -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(days=settings.BACKUP_RETENTION_DAYS)
    removed = 0
    for path in _backup_files():
        if datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc) < cutoff:
            meta = path.with_suffix(path.suffix + ".meta.json")
            if meta.exists():
                meta.unlink()
            path.unlink()
            removed += 1
    _state["last_cleanup"] = datetime.now(timezone.utc)
    return removed


async def cleanup_old_backups_async() -> int:
    return await asyncio.to_thread(cleanup_old_backups)


# ─────────────────────────────────────────────────────────────────────────────
# Auto backup loop (runs in FastAPI lifespan)
# ─────────────────────────────────────────────────────────────────────────────

def _interval_seconds() -> float:
    return max(settings.BACKUP_INTERVAL_HOURS, 1) * 3600


def _debounce_seconds() -> float:
    return max(settings.BACKUP_MUTATION_DEBOUNCE_MINUTES, 5) * 60


async def _maybe_auto_backup() -> None:
    if not settings.BACKUP_ENABLED:
        return
    now = datetime.now(timezone.utc)
    last = _state["last_backup"]

    should_run = False
    reason = "auto_schedule"
    if last is None:
        should_run = True
    else:
        elapsed = (now - last).total_seconds()
        if elapsed >= _interval_seconds():
            should_run = True
        elif settings.BACKUP_ON_MUTATION and _state["mutation_count"] > 0 and elapsed >= _debounce_seconds():
            should_run = True
            reason = "auto_mutation"

    if not should_run:
        return

    try:
        await create_backup(scope="full", reason=reason, created_by="system")
        _state["mutation_count"] = 0
    except Exception as exc:
        logger.warning(f"Auto backup failed: {exc}")

    if settings.BACKUP_AUTO_CLEANUP:
        last_cleanup = _state["last_cleanup"]
        cleanup_interval = max(settings.BACKUP_CLEANUP_INTERVAL_HOURS, 1) * 3600
        if last_cleanup is None or (now - last_cleanup).total_seconds() >= cleanup_interval:
            try:
                removed = await asyncio.to_thread(cleanup_old_backups)
                if removed:
                    logger.info(f"Auto cleanup removed {removed} old backup(s)")
            except Exception as exc:
                logger.warning(f"Auto cleanup failed: {exc}")


async def auto_backup_loop() -> None:
    logger.info(
        "Backup scheduler started: interval=%sh on_mutation=%s path=%s",
        settings.BACKUP_INTERVAL_HOURS,
        settings.BACKUP_ON_MUTATION,
        settings.BACKUP_PATH,
    )
    while True:
        try:
            await _maybe_auto_backup()
        except Exception as exc:
            logger.warning(f"Backup scheduler error: {exc}")
        await asyncio.sleep(60)
