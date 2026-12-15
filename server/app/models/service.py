import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, LargeBinary, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models._common import created_at, in_list, uuid_pk

CONNECTION_STATUSES = ("connected", "expired")


class ServiceConnection(Base):
    """A service (GitHub, Google...) connected by a user through OAuth2."""

    __tablename__ = "service_connections"
    __table_args__ = (
        UniqueConstraint("user_id", "service"),
        CheckConstraint(in_list("status", CONNECTION_STATUSES), name="status"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    # Name of the service in the catalogue (/about.json).
    service: Mapped[str] = mapped_column(String(64))
    account: Mapped[str] = mapped_column(String(320))
    status: Mapped[str] = mapped_column(String(16), server_default="connected")
    # Tokens are encrypted by the application before they are stored.
    access_token_encrypted: Mapped[bytes] = mapped_column(LargeBinary)
    refresh_token_encrypted: Mapped[bytes | None] = mapped_column(LargeBinary)
    token_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    token_refreshed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    scopes: Mapped[list[str]] = mapped_column(JSONB, server_default="[]")
    denied: Mapped[list[str]] = mapped_column(JSONB, server_default="[]")
    connected_at: Mapped[datetime] = created_at()
    expired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
