import io
import logging
import os
import uuid
from pathlib import Path
from typing import Optional

from app.core.config import settings

logger = logging.getLogger("pos_erp.storage")

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


def _get_client():
    from minio import Minio
    return Minio(
        settings.MINIO_ENDPOINT,
        access_key=settings.MINIO_ACCESS_KEY,
        secret_key=settings.MINIO_SECRET_KEY,
        secure=False,
    )


def _ensure_bucket(client, bucket: str):
    if not client.bucket_exists(bucket):
        client.make_bucket(bucket)


def validate_image(content_type: str, file_size: int, filename: str = "") -> Optional[str]:
    if content_type not in ALLOWED_IMAGE_TYPES:
        return f"Invalid file type: {content_type}. Allowed: jpg, png, webp, gif"
    if file_size > MAX_FILE_SIZE:
        return f"File too large: {file_size} bytes. Max: {MAX_FILE_SIZE} bytes"
    if filename:
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if ext and ext not in ALLOWED_IMAGE_EXTENSIONS:
            return f"Invalid file extension: {ext}. Allowed: {', '.join(ALLOWED_IMAGE_EXTENSIONS)}"
    return None


def _minio_available() -> bool:
    """Check whether the MinIO client is installed and the service reachable."""
    try:
        from minio import Minio  # noqa: F401
        client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=False,
        )
        client.bucket_exists("__health__")
        return True
    except Exception as e:
        logger.warning(f"MinIO not available ({e}); falling back to local disk storage")
        return False


def _local_path(bucket: str, object_name: str) -> Path:
    return Path(settings.MEDIA_DIR) / bucket / object_name


def _save_local(bucket: str, object_name: str, file_bytes: bytes) -> str:
    """Persist an object on the local filesystem and return a servable URL."""
    dest = _local_path(bucket, object_name)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(file_bytes)
    url = f"{settings.API_BASE_URL}{settings.API_V1_STR}/ecommerce/media/{bucket}/{object_name}"
    logger.info(f"Image stored locally: {dest}")
    return url


def _remove_local(bucket: str, object_name: str) -> bool:
    try:
        dest = _local_path(bucket, object_name)
        if dest.exists():
            dest.unlink()
            return True
    except Exception as e:
        logger.warning(f"Local delete failed: {e}")
    return False


async def upload_file(
    file_bytes: bytes,
    file_name: str,
    content_type: str,
    bucket: str = "kyc-documents",
) -> Optional[str]:
    ext = file_name.rsplit(".", 1)[-1] if "." in file_name else "bin"
    object_name = f"{uuid.uuid4()}.{ext}"

    if _minio_available():
        try:
            client = _get_client()
            _ensure_bucket(client, bucket)
            client.put_object(
                bucket,
                object_name,
                io.BytesIO(file_bytes),
                length=len(file_bytes),
                content_type=content_type,
            )
            url = f"http://{settings.MINIO_ENDPOINT}/{bucket}/{object_name}"
            logger.info(f"File uploaded: {url}")
            return url
        except Exception as e:
            logger.error(f"MinIO upload failed ({e}); falling back to local disk")
            return _save_local(bucket, object_name, file_bytes)

    return _save_local(bucket, object_name, file_bytes)


async def upload_image(
    file_bytes: bytes,
    file_name: str,
    content_type: str,
    folder: str = "",
    bucket: str = None,
) -> Optional[str]:
    bucket = bucket or settings.MINIO_BUCKET_PRODUCTS
    ext = file_name.rsplit(".", 1)[-1].lower() if "." in file_name else "jpg"
    object_name = f"{folder}/{uuid.uuid4()}.{ext}" if folder else f"{uuid.uuid4()}.{ext}"

    if _minio_available():
        try:
            client = _get_client()
            _ensure_bucket(client, bucket)
            client.put_object(
                bucket,
                object_name,
                io.BytesIO(file_bytes),
                length=len(file_bytes),
                content_type=content_type,
            )
            url = f"http://{settings.MINIO_ENDPOINT}/{bucket}/{object_name}"
            logger.info(f"Image uploaded: {url}")
            return url
        except Exception as e:
            logger.error(f"MinIO upload failed ({e}); falling back to local disk")
            return _save_local(bucket, object_name, file_bytes)

    return _save_local(bucket, object_name, file_bytes)


async def delete_file(url: str) -> bool:
    try:
        # Local-disk URL served via the API media proxy (e.g. http://.../ecommerce/media/bucket/obj)
        if "/ecommerce/media/" in url:
            marker = "/ecommerce/media/"
            rel = url.split(marker, 1)[1].strip("/")
            parts = rel.split("/", 1)
            if len(parts) == 2:
                return _remove_local(parts[0], parts[1])
            return False

        parts = url.split("/", 4)
        if len(parts) < 5:
            return False
        bucket = parts[3]
        object_name = parts[4]
        if _minio_available():
            client = _get_client()
            client.remove_object(bucket, object_name)
            logger.info(f"File deleted: {url}")
            return True
        return _remove_local(bucket, object_name)
    except Exception as e:
        logger.error(f"File delete failed: {e}")
        return False
