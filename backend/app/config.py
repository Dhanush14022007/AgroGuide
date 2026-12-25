from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    app_name: str = "AgroGuide"
    app_env: str = "development"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Defaults to local SQLite for zero-config startup; set PostgreSQL/Supabase URL in .env
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'agroguide.db').as_posix()}"

    jwt_secret_key: str = "agroguide-dev-secret-change-in-production-min-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"

    openweather_api_key: str = ""

    upload_dir: str = str(BACKEND_DIR / "uploads")
    max_upload_mb: int = 10

    model_config = SettingsConfigDict(
        env_file=[str(ROOT_DIR / ".env"), str(BACKEND_DIR / ".env")],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.upload_dir)
        path.mkdir(parents=True, exist_ok=True)
        return path


settings = Settings()
