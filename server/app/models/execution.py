"""Hook state, event de-duplication and run history."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models._common import created_at, in_list, updated_at, uuid_pk

RUN_STATUSES = ("pending", "running", "success", "failed", "skipped")
STEP_STATUSES = ("success", "failed", "skipped", "not_run")
RUN_STEP_KINDS = ("trigger", "reaction", "condition")


class HookState(Base):
    """Where the hook of a workflow stands: what it has already seen, when to look next."""

    __tablename__ = "hook_states"
    __table_args__ = (Index("ix_hook_states_next_check_at", "next_check_at"),)

    workflow_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("workflows.id", ondelete="CASCADE"), primary_key=True
    )
    # Provider-specific position (last id seen, ETag, history id...).
    cursor: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    next_check_at: Mapped[datetime] = created_at()
    last_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    consecutive_failures: Mapped[int] = mapped_column(Integer, server_default="0")
    last_error: Mapped[str | None] = mapped_column(Text)
    updated_at: Mapped[datetime] = updated_at()


class HookEvent(Base):
    """An occurrence of an Action already seen by a workflow.

    The unique (workflow_id, event_key) lets a hook record an event with
    INSERT ... ON CONFLICT DO NOTHING: an event is never treated as new twice,
    even after a restart. Rows outlive the 30-day run history on purpose.
    """

    __tablename__ = "hook_events"
    __table_args__ = (UniqueConstraint("workflow_id", "event_key"),)

    id: Mapped[uuid.UUID] = uuid_pk()
    workflow_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workflows.id", ondelete="CASCADE"))
    event_key: Mapped[str] = mapped_column(String(255))
    seen_at: Mapped[datetime] = created_at()


class Execution(Base):
    """One run of a workflow, started by one hook event."""

    __tablename__ = "executions"
    __table_args__ = (
        CheckConstraint(in_list("status", RUN_STATUSES), name="status"),
        CheckConstraint("steps_executed <= steps_total", name="steps_count"),
        # History of a user, newest first, optionally filtered by status (GET /runs).
        Index("ix_executions_owner_id_created_at", "owner_id", text("created_at DESC")),
        Index(
            "ix_executions_owner_id_status_created_at",
            "owner_id",
            "status",
            text("created_at DESC"),
        ),
        # History and last run of one workflow.
        Index("ix_executions_workflow_id_created_at", "workflow_id", text("created_at DESC")),
        # Purge after 30 days.
        Index("ix_executions_created_at", "created_at"),
        # Workers claim pending runs with SELECT ... FOR UPDATE SKIP LOCKED.
        Index(
            "ix_executions_pending",
            "created_at",
            postgresql_where=text("status = 'pending'"),
        ),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    number: Mapped[int] = mapped_column(BigInteger, Identity(), unique=True)
    workflow_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workflows.id", ondelete="CASCADE"))
    # Copied from the workflow so history queries need no join.
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    hook_event_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("hook_events.id", ondelete="SET NULL"), index=True
    )
    workflow_version: Mapped[int] = mapped_column(Integer)
    # The definition as it was when the run started, so history stays readable
    # after the workflow is edited.
    definition: Mapped[dict[str, Any]] = mapped_column(JSONB)
    status: Mapped[str] = mapped_column(String(8), server_default="pending")
    event: Mapped[str] = mapped_column(String(255), server_default="")
    origin_source: Mapped[str] = mapped_column(String(64))
    origin_identifier: Mapped[str] = mapped_column(String(255))
    origin_received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = created_at()
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    error: Mapped[str | None] = mapped_column(Text)
    explanation: Mapped[list[str]] = mapped_column(JSONB, server_default="[]")
    steps_total: Mapped[int] = mapped_column(Integer, server_default="0")
    steps_executed: Mapped[int] = mapped_column(Integer, server_default="0")


class ExecutionStep(Base):
    """What one step of a run received, published, and how it ended."""

    __tablename__ = "execution_steps"
    __table_args__ = (
        UniqueConstraint("execution_id", "position"),
        CheckConstraint(in_list("kind", RUN_STEP_KINDS), name="kind"),
        CheckConstraint(in_list("status", STEP_STATUSES), name="status"),
        CheckConstraint("branch IS NULL OR branch IN ('if_true', 'if_false')", name="branch"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    execution_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("executions.id", ondelete="CASCADE")
    )
    position: Mapped[int] = mapped_column(Integer)
    node_id: Mapped[str] = mapped_column(String(16))
    kind: Mapped[str] = mapped_column(String(16))
    branch: Mapped[str | None] = mapped_column(String(8))
    status: Mapped[str] = mapped_column(String(8))
    # Parameters after substitution, and the keys the step published.
    input: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    output: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    error: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
