"""Workflows, stored as one row per step (see docs/developer/WorkflowModel.md)."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.models._common import created_at, in_list, updated_at, uuid_pk

STEP_KINDS = ("trigger", "reaction", "condition")
BRANCHES = ("main", "if_true", "if_false")
ON_MISSING = ("fail", "skip", "empty")
OPERATORS = ("equals", "not_equals", "contains", "not_contains")


class Workflow(Base):
    __tablename__ = "workflows"
    __table_args__ = (
        CheckConstraint("length(btrim(name)) BETWEEN 1 AND 100", name="name"),
        CheckConstraint("length(description) <= 500", name="description"),
        Index("ix_workflows_owner_id_updated_at", "owner_id", text("updated_at DESC")),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(500), server_default="")
    enabled: Mapped[bool] = mapped_column(Boolean, server_default="false")
    disabled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Incremented at every save; a run records the version it executed.
    version: Mapped[int] = mapped_column(Integer, server_default="1")
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()

    steps: Mapped[list["WorkflowStep"]] = relationship(
        back_populates="workflow",
        cascade="all, delete-orphan",
        order_by="(WorkflowStep.branch, WorkflowStep.position)",
    )


class WorkflowStep(Base):
    """The trigger, a reaction or the condition of a workflow.

    `branch` and `position` give the order of execution; `node_id` is the id used
    in references (`{{ node_2.file_id }}`) and carries no order.
    """

    __tablename__ = "workflow_steps"
    __table_args__ = (
        # One `trigger` and one `cond_1` at most per workflow, and ids are unique.
        UniqueConstraint("workflow_id", "node_id"),
        UniqueConstraint("workflow_id", "branch", "position"),
        CheckConstraint(in_list("kind", STEP_KINDS), name="kind"),
        CheckConstraint(in_list("branch", BRANCHES), name="branch"),
        CheckConstraint(in_list("on_missing", ON_MISSING), name="on_missing"),
        CheckConstraint("position >= 0", name="position"),
        CheckConstraint(
            "(kind = 'trigger' AND node_id = 'trigger' AND branch = 'main' AND position = 0"
            " AND service IS NOT NULL AND name IS NOT NULL)"
            " OR (kind = 'reaction' AND node_id ~ '^node_[0-9]+$'"
            " AND service IS NOT NULL AND name IS NOT NULL)"
            " OR (kind = 'condition' AND node_id = 'cond_1' AND branch = 'main'"
            " AND service IS NULL AND name IS NULL AND condition_left IS NOT NULL"
            f" AND {in_list('condition_operator', OPERATORS)}"
            " AND length(btrim(condition_right)) BETWEEN 1 AND 500)",
            name="shape",
        ),
        # Hooks look up the enabled workflows watching a given Action.
        Index(
            "ix_workflow_steps_trigger_service_name",
            "service",
            "name",
            postgresql_where=text("kind = 'trigger'"),
        ),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    workflow_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("workflows.id", ondelete="CASCADE"))
    node_id: Mapped[str] = mapped_column(String(16))
    kind: Mapped[str] = mapped_column(String(16))
    branch: Mapped[str] = mapped_column(String(8))
    position: Mapped[int] = mapped_column(Integer)
    service: Mapped[str | None] = mapped_column(String(64))
    name: Mapped[str | None] = mapped_column(String(64))
    params: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default="{}")
    on_missing: Mapped[str] = mapped_column(String(8), server_default="fail")
    condition_left: Mapped[str | None] = mapped_column(String(160))
    condition_operator: Mapped[str | None] = mapped_column(String(16))
    condition_right: Mapped[str | None] = mapped_column(String(500))

    workflow: Mapped[Workflow] = relationship(back_populates="steps")


def steps_from_definition(definition: dict[str, Any]) -> list[WorkflowStep]:
    """Rows of `workflow_steps` for a WorkflowDefinition (docs/developer/WorkflowModel.md).

    The definition is expected to be validated already; this only maps it.
    """

    def step(node: dict[str, Any], kind: str, branch: str, position: int) -> WorkflowStep:
        return WorkflowStep(
            node_id=node["id"],
            kind=kind,
            branch=branch,
            position=position,
            service=node["service"],
            name=node["name"],
            params=node.get("params", {}),
            on_missing=node.get("on_missing", "fail"),
        )

    rows = [step(definition["trigger"], "trigger", "main", 0)]
    rows += [
        step(node, "reaction", "main", index)
        for index, node in enumerate(definition["reactions"], start=1)
    ]
    condition = definition.get("condition")
    if condition:
        rows.append(
            WorkflowStep(
                node_id=condition["id"],
                kind="condition",
                branch="main",
                position=len(rows),
                condition_left=condition["left"],
                condition_operator=condition["operator"],
                condition_right=condition["right"],
            )
        )
        for branch in ("if_true", "if_false"):
            rows += [step(node, "reaction", branch, i) for i, node in enumerate(condition[branch])]
    return rows


def definition_from_steps(workflow: Workflow, steps: list[WorkflowStep]) -> dict[str, Any]:
    """The WorkflowDefinition stored in `workflows` and `workflow_steps`."""
    ordered = sorted(steps, key=lambda row: (row.branch, row.position))

    def node(row: WorkflowStep) -> dict[str, Any]:
        return {
            "id": row.node_id,
            "service": row.service,
            "name": row.name,
            "params": row.params,
            "on_missing": row.on_missing,
        }

    def branch(name: str) -> list[dict[str, Any]]:
        return [node(row) for row in ordered if row.branch == name]

    trigger = next(row for row in ordered if row.kind == "trigger")
    condition = next((row for row in ordered if row.kind == "condition"), None)
    return {
        "name": workflow.name,
        "description": workflow.description,
        "trigger": node(trigger),
        "reactions": [node(row) for row in ordered if row.kind == "reaction" and row.branch == "main"],
        "condition": condition
        and {
            "id": condition.node_id,
            "left": condition.condition_left,
            "operator": condition.condition_operator,
            "right": condition.condition_right,
            "if_true": branch("if_true"),
            "if_false": branch("if_false"),
        },
    }
