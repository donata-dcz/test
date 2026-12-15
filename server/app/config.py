from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Server settings, read from the environment (and from `.env` in development)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "AREA server"
    app_version: str = "0.1.0"
    port: int = 8080
    database_url: str = Field(
        default="postgresql+asyncpg://area:area@localhost:5432/area",
        description="SQLAlchemy async URL of the database.",
    )
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:8081"]
    secret_key: str = "change-me-in-production-32-bytes-min"
    web_url: str = "http://localhost:5173"
    # Emails. Without a user and a password, links are printed in the logs.
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: SecretStr = SecretStr("")
    # Hooks. Seconds between two polls, per trigger type: {"rss.new_item": 60}.
    # Absent: the value declared by the connector.
    scheduler_enabled: bool = True
    poll_intervals: dict[str, int] = {}


@lru_cache
def get_settings() -> Settings:
    return Settings()
