"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent


class Settings(BaseSettings):
    """Runtime settings for the ALANKAAR backend."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ALANKAAR_ENV: str = "development"
    ALANKAAR_SECRET_KEY: str = "dev-insecure-change-me-in-production"
    ALANKAAR_ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    ALANKAAR_DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'alankaar.db').as_posix()}"

    ALANKAAR_ADMIN_EMAIL: str = "admin@alankaar.bbdu.ac.in"
    ALANKAAR_ADMIN_NAME: str = "ALANKAAR Administrator"
    ALANKAAR_ADMIN_PASSWORD: str = "Alankaar@BBDEG2026"
    ALANKAAR_OFFICIAL_EMAIL: str | None = "alankaarforum@gmail.com"

    ALANKAAR_CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    ALANKAAR_STORAGE_BACKEND: str = "local"
    ALANKAAR_UPLOAD_DIR: str = "uploads"

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.ALANKAAR_CORS_ORIGINS.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        p = Path(self.ALANKAAR_UPLOAD_DIR)
        return p if p.is_absolute() else (BASE_DIR / p)


@lru_cache
def get_settings() -> Settings:
    return Settings()
