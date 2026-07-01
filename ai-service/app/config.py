from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Service"
    VERSION: str = "1.0.0"

    DATABASE_URL: str = "postgresql+psycopg2://pos_erp_user:pos_erp_pass@localhost:5432/pos_erp"
    REDIS_URL: str = "redis://localhost:6379/0"
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o-mini"
    BACKEND_API_URL: str = "http://localhost:8000/api/v1"
    ENABLE_AI: bool = True

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
