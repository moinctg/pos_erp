import io
import logging
import uuid
from typing import Optional

from app.core.config import settings

logger = logging.getLogger("pos_erp.storage")


async def upload_file(
    file_bytes: bytes,
    file_name: str,
    content_type: str,
    bucket: str = "kyc-documents",
) -> Optional[str]:
    try:
        from minio import Minio
        client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=False,
        )
        found = client.bucket_exists(bucket)
        if not found:
            client.make_bucket(bucket)

        ext = file_name.rsplit(".", 1)[-1] if "." in file_name else "bin"
        object_name = f"{uuid.uuid4()}.{ext}"

        client.put_object(
            bucket,
            object_name,
            io.BytesIO(file_bytes),
            length=len(file_bytes),
            content_type=content_type,
        )

        url = f"{settings.MINIO_ENDPOINT}/{bucket}/{object_name}"
        logger.info(f"File uploaded: {url}")
        return url
    except Exception as e:
        logger.error(f"File upload failed: {e}")
        return None
