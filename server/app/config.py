import logging
import secrets
from functools import lru_cache

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("uvicorn.error")

MIN_SECRET_KEY = 32
PUBLIC_SECRET_KEYS = {"change-me-in-production-32-bytes-min"}
KEY_HELP = "generate one with: openssl rand -hex 32"


class SettingsError(Exception):
    pass


class Settings(BaseSettings):
    """Server settings, read from the environment (and from `.env` in development)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "AREA server"
    app_version: str = "0.1.0"
    # Commit this server was built from (set by the image build, see docs/developer/Releases.md).
    app_commit: str = "unknown"
    port: int = 8080
    database_url: str = Field(
        default="postgresql+asyncpg://area:area@localhost:5432/area",
        description="SQLAlchemy async URL of the database.",
    )
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:8081"]
    secret_key: SecretStr = SecretStr("")
    web_url: str = "http://localhost:5173"
    # Public address of this server: Google sends the browser back to it after sign-in.
    api_url: str = "http://localhost:8080"
    # Google OAuth2 (https://console.cloud.google.com/apis/credentials). Without them the
    # "Sign in with Google" button and the Google service are unavailable.
    google_client_id: str = ""
    google_client_secret: SecretStr = SecretStr("")
    # Key that encrypts the stored service tokens. Empty: derived from SECRET_KEY.
    token_encryption_key: SecretStr = SecretStr("")
    # Emails. Without a user and a password, links are printed in the logs.
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: SecretStr = SecretStr("")
    # Hooks. Seconds between two polls, per trigger type: {"rss.new_item": 60}.
    # Absent: the value declared by the connector.
    scheduler_enabled: bool = True
    poll_intervals: dict[str, int] = {}

    @field_validator("secret_key")
    @classmethod
    def usable_secret_key(cls, key: SecretStr) -> SecretStr:
        value = key.get_secret_value()
        if not value:
            logger.warning("SECRET_KEY is not set: a random key is used, so a restart signs everyone out.")
            return SecretStr(secrets.token_hex(MIN_SECRET_KEY))
        if value in PUBLIC_SECRET_KEYS:
            raise SettingsError(f"SECRET_KEY is public: {KEY_HELP}")
        if len(value) < MIN_SECRET_KEY:
            raise SettingsError(f"SECRET_KEY needs at least {MIN_SECRET_KEY} characters: {KEY_HELP}")
        return key


@lru_cache
def get_settings() -> Settings:
    return Settings()
