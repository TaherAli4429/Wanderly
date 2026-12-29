from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_BACKEND_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

_WEAK_SECRET_MARKERS = (
    "replace_with",
    "changeme",
    "secret",
    "default",
    "example",
    "your_password",
)


class Settings(BaseSettings):
    """Application settings loaded strictly from environment variables / .env."""

    model_config = SettingsConfigDict(
        env_file=_BACKEND_ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="Wanderly")
    app_env: Literal["development", "test", "production"] = Field(default="development")
    debug: bool = Field(default=False)
    api_v1_prefix: str = Field(default="/api/v1")

    database_url: str = Field(default="")

    jwt_secret_key: str = Field(default="")
    jwt_algorithm: str = Field(default="HS256")
    access_token_expire_minutes: int = Field(default=30, ge=1, le=1440)
    refresh_token_expire_days: int = Field(default=30, ge=1, le=365)
    password_reset_token_expire_minutes: int = Field(default=30, ge=5, le=1440)

    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:8081", "http://localhost:19006"]
    )

    email_provider: Literal["console", "smtp"] = Field(default="console")
    smtp_host: str = Field(default="")
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_username: str = Field(default="")
    smtp_password: str = Field(default="")
    smtp_from_email: str = Field(default="no-reply@wanderly.example")
    smtp_use_tls: bool = Field(default=True)

    rate_limit_login_max_attempts: int = Field(default=10, ge=1)
    rate_limit_login_window_seconds: int = Field(default=60, ge=1)
    rate_limit_reset_max_attempts: int = Field(default=5, ge=1)
    rate_limit_reset_window_seconds: int = Field(default=300, ge=1)

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, value: object) -> str:
        if not isinstance(value, str):
            return ""
        url = value.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                import json

                parsed = json.loads(raw)
                return [str(item).strip() for item in parsed if str(item).strip()]
            return [origin.strip() for origin in raw.split(",") if origin.strip()]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        return ["http://localhost:8081", "http://localhost:19006"]

    @model_validator(mode="after")
    def validate_critical_settings(self) -> Settings:
        if self.app_env == "production":
            lowered_secret = self.jwt_secret_key.lower()
            if len(self.jwt_secret_key) < 32 or any(
                marker in lowered_secret for marker in _WEAK_SECRET_MARKERS
            ):
                raise ValueError(
                    "JWT_SECRET_KEY must be at least 32 characters and non-placeholder in production."
                )
            if not self.database_url or "your_password" in self.database_url.lower():
                raise ValueError("DATABASE_URL must be configured with real credentials in production.")
            if "*" in self.cors_origins:
                raise ValueError(
                    "Wildcard CORS_ORIGINS ('*') is not permitted in production with credentials enabled."
                )
            if self.email_provider == "smtp" and not self.smtp_host:
                raise ValueError("SMTP_HOST is required when EMAIL_PROVIDER=smtp in production.")
        return self

    def validate_runtime_readiness(self) -> None:
        """Fail fast at server startup if required runtime secrets are missing."""
        if not self.database_url:
            raise RuntimeError(
                "DATABASE_URL is not configured. Copy backend/.env.example to backend/.env and set DATABASE_URL."
            )
        if self.app_env != "test" and "your_password" in self.database_url.lower():
            raise RuntimeError(
                "DATABASE_URL still contains the YOUR_PASSWORD placeholder. "
                "Run `python scripts/configure_postgres.py` locally to set your PostgreSQL password."
            )
        if not self.jwt_secret_key or len(self.jwt_secret_key) < 16:
            raise RuntimeError(
                "JWT_SECRET_KEY must be set (minimum 16 characters, 32+ recommended)."
            )
        if self.app_env != "test" and any(
            marker in self.jwt_secret_key.lower() for marker in _WEAK_SECRET_MARKERS
        ):
            raise RuntimeError(
                "JWT_SECRET_KEY contains placeholder text. Generate a strong random key in backend/.env."
            )


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
