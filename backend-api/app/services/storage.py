import io
import logging
import uuid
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


async def upload_file(
    file_bytes: bytes,
    file_name: str,
    content_type: str,
    bucket: str = "kyc-documents",
) -> Optional[str]:
    try:
        client = _get_client()
        _ensure_bucket(client, bucket)

        ext = file_name.rsplit(".", 1)[-1] if "." in file_name else "bin"
        object_name = f"{uuid.uuid4()}.{ext}"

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
        logger.error(f"File upload failed: {e}")
        return None


async def upload_image(
    file_bytes: bytes,
    file_name: str,
    content_type: str,
    folder: str = "",
    bucket: str = None,
) -> Optional[str]:
    bucket = bucket or settings.MINIO_BUCKET_PRODUCTS
    try:
        client = _get_client()
        _ensure_bucket(client, bucket)

        ext = file_name.rsplit(".", 1)[-1].lower() if "." in file_name else "jpg"
        object_name = f"{folder}/{uuid.uuid4()}.{ext}" if folder else f"{uuid.uuid4()}.{ext}"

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
        logger.error(f"Image upload failed: {e}")
        return None


async def delete_file(url: str) -> bool:
    try:
        client = _get_client()
        parts = url.split("/", 4)
        if len(parts) < 5:
            return False
        bucket = parts[3]
        object_name = parts[4]
        client.remove_object(bucket, object_name)
        logger.info(f"File deleted: {url}")
        return True
    except Exception as e:
        logger.error(f"File delete failed: {e}")
        return False
