
import uuid
from collections import defaultdict
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user
from app.db import get_session
from app.models import Execution, ExecutionStep

router = APIRouter(tags=["history"])


def _node_catalog(definition: dict) -> dict[str, dict]:
    """Find the definition of every node in the workflow snapshot."""
    nodes: dict[str, dict] = {}

    trigger = definition.get("trigger")
    if isinstance(trigger, dict):
        nodes[trigger.get("id", "trigger")] = trigger

    for node in definition.get("reactions", []):
        if isinstance(node, dict):
            nodes[node.get("id", "")] = node

    condition = definition.get("condition")
    if isinstance(condition, dict):
        nodes[condition.get("id", "cond_1")] = condition

        for branch in ("if_true", "if_false"):
            for node in condition.get(branch, []):
                if isinstance(node, dict):
                    nodes[node.get("id", "")] = node

    return nodes


def _duration(started_at, finished_at):
    if started_at is None or finished_at is None:
        return None
    return max(0, int((finished_at - started_at).total_seconds() * 1000))


def _serialize_execution(execution: Execution, steps: list[ExecutionStep]) -> dict:
    definition = execution.definition or {}
    catalog = _node_catalog(definition)

    nodes = []
    detailed_steps = []

    for step in steps:
        node = catalog.get(step.node_id, {})
        service = node.get("service")

        nodes.append({
            "service": service or ("Condition" if step.kind == "condition" else "Unknown"),
            "kind": step.kind,
            "status": step.status,
        })

        started = step.started_at
        finished = step.finished_at

        detailed_steps.append({
            "node_id": step.node_id,
            "kind": step.kind,
            "service_title": service,
            "title": node.get("name") or step.node_id,
            "branch": (
                "true" if step.branch == "if_true"
                else "false" if step.branch == "if_false"
                else None
            ),
            "status": step.status,
            "duration_ms": _duration(started, finished),
            "data": [
                {"key": str(key), "value": str(value)}
                for key, value in (step.output or {}).items()
            ],
            "error": step.error,
        })

    started_at = execution.started_at or execution.created_at

    return {
        "id": str(execution.id),
        "number": execution.number,
        "workflow_id": str(execution.workflow_id),
        "workflow_title": definition.get("name", "Workflow"),
        "workflow_name": definition.get("name", "Workflow"),
        "status": execution.status,
        "event": execution.event,
        "started_at": started_at.isoformat() if started_at else None,
        "finished_at": (
            execution.finished_at.isoformat()
            if execution.finished_at else None
        ),
        "duration_ms": _duration(started_at, execution.finished_at),
        "error": execution.error,
        "nodes": nodes,
        "steps": detailed_steps,
        "steps_total": execution.steps_total,
        "steps_executed": execution.steps_executed,
        "explanation": execution.explanation or [],
        "origin": {
            "source": execution.origin_source,
            "identifier": execution.origin_identifier,
            "received_at": execution.origin_received_at.isoformat(),
        },
    }


async def _load_executions(
    database: AsyncSession,
    user_id: uuid.UUID,
    *,
    workflow_id: uuid.UUID | None = None,
    limit: int = 50,
) -> list[dict]:
    statement = (
        select(Execution)
        .where(
            Execution.owner_id == user_id,
            Execution.created_at >= datetime.now(UTC) - timedelta(days=30),
        )
        .order_by(Execution.created_at.desc())
        .limit(limit)
    )

    if workflow_id is not None:
        statement = statement.where(Execution.workflow_id == workflow_id)

    executions = list((await database.scalars(statement)).all())

    if not executions:
        return []

    execution_ids = [execution.id for execution in executions]

    steps_statement = (
        select(ExecutionStep)
        .where(ExecutionStep.execution_id.in_(execution_ids))
        .order_by(ExecutionStep.position)
    )
    all_steps = list((await database.scalars(steps_statement)).all())

    steps_by_execution = defaultdict(list)
    for step in all_steps:
        steps_by_execution[step.execution_id].append(step)

    return [
        _serialize_execution(
            execution,
            steps_by_execution[execution.id],
        )
        for execution in executions
    ]


@router.get("/executions")
async def list_executions(
    limit: int = Query(default=50, ge=1, le=100),
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    """Compatibility endpoint used by the mobile application."""
    items = await _load_executions(database, user_id, limit=limit)
    return {"items": items}


@router.get("/workflows/{workflow_id}/executions")
async def list_workflow_executions(
    workflow_id: uuid.UUID,
    limit: int = Query(default=50, ge=1, le=100),
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    """Executions belonging to one workflow."""
    items = await _load_executions(
        database,
        user_id,
        workflow_id=workflow_id,
        limit=limit,
    )
    return {"items": items}


@router.get("/runs")
async def list_runs(
    status: str = Query(default="all"),
    period: str = Query(default="30d"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=8, ge=1, le=100),
    q: str | None = None,
    workflow: uuid.UUID | None = None,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    """Paginated history endpoint used by the web client."""
    if status not in {"all", "failed", "success"}:
        raise HTTPException(422, "Invalid status filter.")

    if period not in {"24h", "7d", "30d"}:
        raise HTTPException(422, "Invalid period filter.")

    days = {"24h": 1, "7d": 7, "30d": 30}[period]
    since = datetime.now(UTC) - timedelta(days=days)

    statement = select(Execution).where(
        Execution.owner_id == user_id,
        Execution.created_at >= since,
    )

    if status != "all":
        statement = statement.where(Execution.status == status)

    if workflow is not None:
        statement = statement.where(Execution.workflow_id == workflow)

    if q:
        search = q.strip()
        pattern = f"%{search}%"

        search_filters = [
            Execution.event.ilike(pattern),
            Execution.definition["name"].astext.ilike(pattern),
        ]

        run_number = search.removeprefix("#")
        if run_number.isdigit():
            search_filters.append(Execution.number == int(run_number))

        statement = statement.where(or_(*search_filters))

    executions = list(
        (
            await database.scalars(
                statement
                .order_by(Execution.created_at.desc())
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        ).all()
    )

    count_statement = select(Execution.id).where(
        Execution.owner_id == user_id,
        Execution.created_at >= since,
    )

    if status != "all":
        count_statement = count_statement.where(Execution.status == status)

    if workflow is not None:
        count_statement = count_statement.where(
            Execution.workflow_id == workflow
        )

    if q:
        search = q.strip()
        pattern = f"%{search}%"

        search_filters = [
            Execution.event.ilike(pattern),
            Execution.definition["name"].astext.ilike(pattern),
        ]

        run_number = search.removeprefix("#")
        if run_number.isdigit():
            search_filters.append(Execution.number == int(run_number))

        count_statement = count_statement.where(or_(*search_filters))

    total = len((await database.scalars(count_statement)).all())

    if not executions:
        return {
            "items": [],
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    execution_ids = [execution.id for execution in executions]
    steps_statement = (
        select(ExecutionStep)
        .where(ExecutionStep.execution_id.in_(execution_ids))
        .order_by(ExecutionStep.position)
    )
    all_steps = list((await database.scalars(steps_statement)).all())

    steps_by_execution = defaultdict(list)
    for step in all_steps:
        steps_by_execution[step.execution_id].append(step)

    items = [
        _serialize_execution(
            execution,
            steps_by_execution[execution.id],
        )
        for execution in executions
    ]

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/runs/{run_id}")
async def read_run(
    run_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    execution = await database.scalar(
        select(Execution).where(
            Execution.id == run_id,
            Execution.owner_id == user_id,
            Execution.created_at >= datetime.now(UTC) - timedelta(days=30),
        )
    )

    if execution is None:
        raise HTTPException(404, "Run not found.")

    steps = list(
        (
            await database.scalars(
                select(ExecutionStep)
                .where(ExecutionStep.execution_id == execution.id)
                .order_by(ExecutionStep.position)
            )
        ).all()
    )

    return _serialize_execution(execution, steps)
