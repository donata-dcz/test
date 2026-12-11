from functools import lru_cache

from pydantic import Field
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


@lru_cache
def get_settings() -> Settings:
    return Settings()
