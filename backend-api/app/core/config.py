import logging
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    PROJECT_NAME: str = "POS ERP System"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"

    DATABASE_URL: Optional[str] = None
    REDIS_URL: str = "redis://localhost:6379/0"
    SECRET_KEY: Optional[str] = None
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    OPENAI_API_KEY: Optional[str] = None
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_BUCKET_PRODUCTS: str = "product-images"
    MEDIA_DIR: str = "media"
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    ELASTICSEARCH_URL: str = "http://localhost:9200"

    SMTP_HOST: Optional[str] = None
    SMTP_PORT: Optional[int] = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM_EMAIL: Optional[str] = None
    SMTP_FROM_NAME: str = "POS ERP"
    SMTP_USE_TLS: bool = True

    TWILIO_ACCOUNT_SID: Optional[str] = None
    TWILIO_AUTH_TOKEN: Optional[str] = None
    TWILIO_SMS_FROM: Optional[str] = None
    TWILIO_WHATSAPP_FROM: Optional[str] = None

    AI_SERVICE_URL: str = "http://localhost:8001"
    AI_ENABLED: bool = True

    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost",
        "http://127.0.0.1",
    ]

    SENTRY_DSN: Optional[str] = None
    SENTRY_ENVIRONMENT: str = "development"
    SENTRY_TRACES_SAMPLE_RATE: float = 0.1

    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_DEFAULT: str = "60/minute"

    LOG_LEVEL: str = "INFO"

    MFA_ISSUER_NAME: str = "POS ERP"

    # Data Backup
    BACKUP_ENABLED: bool = True
    BACKUP_PATH: str = "backups"
    BACKUP_INTERVAL_HOURS: int = 6
    BACKUP_ON_MUTATION: bool = True
    BACKUP_MUTATION_DEBOUNCE_MINUTES: int = 30
    BACKUP_RETENTION_DAYS: int = 30
    BACKUP_AUTO_CLEANUP: bool = True
    BACKUP_CLEANUP_INTERVAL_HOURS: int = 24
    BACKUP_VERIFY_PG_TOOLS: bool = True

    # SSL COMMERZ
    SSLCOMMERZ_STORE_ID: Optional[str] = None
    SSLCOMMERZ_STORE_PASSWORD: Optional[str] = None
    SSLCOMMERZ_LIVE: bool = False
    SSLCOMMERZ_SUCCESS_URL: str = "http://localhost:3001/payment/success"
    SSLCOMMERZ_FAIL_URL: str = "http://localhost:3001/payment/fail"
    SSLCOMMERZ_CANCEL_URL: str = "http://localhost:3001/payment/cancel"
    SSLCOMMERZ_IPN_URL: str = "https://your-domain.com/api/v1/payments/ipn"

    # BKASH
    BKASH_USERNAME: Optional[str] = None
    BKASH_PASSWORD: Optional[str] = None
    BKASH_APP_KEY: Optional[str] = None
    BKASH_APP_SECRET: Optional[str] = None
    BKASH_LIVE: bool = False
    BKASH_CALLBACK_URL: str = "http://localhost:3001/payment/bkash-callback"

    # NAGAD
    NAGAD_MERCHANT_ID: Optional[str] = None
    NAGAD_LIVE: bool = False

    # ROCKET
    ROCKET_LIVE: bool = False

    # BANGLA QR (via SSLCommerz)
    BANGLA_QR_ENABLED: bool = True
    BANGLA_QR_EXPIRY_MINUTES: int = 15

    # Payment URLs
    PAYMENT_BASE_URL: str = "http://localhost:3001"
    API_BASE_URL: str = "http://localhost:8000"

    # SSO / OAuth2
    OAUTH_GOOGLE_CLIENT_ID: Optional[str] = None
    OAUTH_GOOGLE_CLIENT_SECRET: Optional[str] = None
    OAUTH_MICROSOFT_CLIENT_ID: Optional[str] = None
    OAUTH_MICROSOFT_CLIENT_SECRET: Optional[str] = None
    OAUTH_GITHUB_CLIENT_ID: Optional[str] = None
    OAUTH_GITHUB_CLIENT_SECRET: Optional[str] = None

    class Config:
        env_file = ".env"
        case_sensitive = True

    def model_post_init(self, __context):
        logger = logging.getLogger("pos_erp.config")
        if not self.SECRET_KEY:
            logger.warning("SECRET_KEY is not set! Using insecure fallback. Set SECRET_KEY in .env for production.")
            self.SECRET_KEY = "development-insecure-key-change-in-production"
        if not self.DATABASE_URL:
            logger.warning("DATABASE_URL is not set! Using default. Set DATABASE_URL in .env for production.")
            self.DATABASE_URL = "postgresql+asyncpg://postgres:postgres@localhost:5432/pos_erp"


settings = Settings()
