import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models._common import created_at, in_list, updated_at, uuid_pk

LANGUAGES = ("fr", "en")
THEMES = ("light", "dark", "system")
IDENTITY_PROVIDERS = ("google",)


class User(Base):
    """An AREA account."""

    __tablename__ = "users"
    __table_args__ = (
        # Case-insensitive uniqueness: "Marc" and "marc" are the same account.
        Index("uq_users_username_lower", text("lower(username)"), unique=True),
        Index("uq_users_email_lower", text("lower(email)"), unique=True),
        CheckConstraint(in_list("language", LANGUAGES), name="language"),
        CheckConstraint(in_list("theme", THEMES), name="theme"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    username: Mapped[str] = mapped_column(String(64))
    email: Mapped[str] = mapped_column(String(320))
    email_confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    language: Mapped[str] = mapped_column(String(2), server_default="fr")
    theme: Mapped[str] = mapped_column(String(6), server_default="system")
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()


class Credential(Base):
    """The local password of a user. Absent for an account that only signs in with Google."""

    __tablename__ = "credentials"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    password_hash: Mapped[str] = mapped_column(String(255))
    changed_at: Mapped[datetime] = created_at()


class Identity(Base):
    """A link between a user and an external identity provider (OIDC)."""

    __tablename__ = "identities"
    __table_args__ = (
        UniqueConstraint("provider", "subject"),
        UniqueConstraint("user_id", "provider"),
        CheckConstraint(in_list("provider", IDENTITY_PROVIDERS), name="provider"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    provider: Mapped[str] = mapped_column(String(32))
    # The provider's stable identifier of the person (OIDC `sub`), never the email.
    subject: Mapped[str] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(320))
    created_at: Mapped[datetime] = created_at()
