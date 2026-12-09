from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    SECRET_KEY: str = "dev-secret-change-me-in-production-please-0123456789"
    ACCESS_TOKEN_DAYS: int = 7
    MEDIA_URL_MINUTES: int = 60

    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'ocuscan.db'}"
    MODEL_DIR: Path = BASE_DIR / "models"
    MEDIA_DIR: Path = BASE_DIR / "media"
    MAX_UPLOAD_MB: int = 10

    ADMIN_EMAIL: str = "admin@ocuscan.app"
    ADMIN_PASSWORD: str = "Admin@12345"
    ADMIN_NAME: str = "System Admin"


settings = Settings()
settings.MODEL_DIR = Path(settings.MODEL_DIR)
settings.MEDIA_DIR = Path(settings.MEDIA_DIR)
if not settings.MODEL_DIR.is_absolute():
    settings.MODEL_DIR = BASE_DIR / settings.MODEL_DIR
if not settings.MEDIA_DIR.is_absolute():
    settings.MEDIA_DIR = BASE_DIR / settings.MEDIA_DIR
settings.MEDIA_DIR.mkdir(parents=True, exist_ok=True)
