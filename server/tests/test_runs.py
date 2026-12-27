
"""The history: the list of runs and the detail of one."""

import asyncio
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.models import Execution, ExecutionStep, User, Workflow
from app.routers.runs import list_runs
from tests.postgres import TEST_DATABASE_URL, needs_postgres, upgrade, wipe


@pytest.fixture
def migrated():
    asyncio.run(wipe())
    upgrade()


def definition(name):
    return {
        "name": name,
        "description": "",
        "trigger": {
            "id": "trigger",
            "service": "chat",
            "name": "post",
        },
        "reactions": [],
        "condition": {
            "id": "cond_1",
            "left": "trigger.title",
            "operator": "contains",
            "right": "x",
            "if_true": [
                {
                    "id": "node_2",
                    "service": "chat",
                    "name": "post",
                    "params": {"message": "m"},
                }
            ],
            "if_false": [
                {
                    "id": "node_3",
                    "service": "chat",
                    "name": "post",
                    "params": {"message": "m"},
                }
            ],
        },
    }


@needs_postgres
@pytest.mark.anyio
async def test_a_user_sees_only_their_runs_with_their_steps(migrated):
    engine = create_async_engine(TEST_DATABASE_URL)
    now = datetime.now(UTC)

    async with AsyncSession(engine, expire_on_commit=False) as db:
        mine, other = (
            User(username=name, email=f"{name}@example.com")
            for name in ("a", "b")
        )
        db.add_all([mine, other])
        await db.flush()

        for user, name, status, age in (
            (mine, "Mine", "failed", 1),
            (mine, "Old", "success", 90),
            (other, "Theirs", "success", 1),
        ):
            workflow = Workflow(
                owner_id=user.id,
                name=name,
                description="",
            )
            db.add(workflow)
            await db.flush()

            run = Execution(
                id=uuid.uuid4(),
                workflow_id=workflow.id,
                owner_id=user.id,
                workflow_version=1,
                definition=definition(name),
                status=status,
                event="Nouvel email",
                origin_source="chat",
                origin_identifier="1",
                origin_received_at=now,
                started_at=now - timedelta(days=age),
                finished_at=now - timedelta(days=age) + timedelta(seconds=2),
                created_at=now - timedelta(days=age),
                error="node_3: Discord refused the message (404).",
            )
            db.add(run)
            await db.flush()

            db.add_all([
                ExecutionStep(
                    execution_id=run.id,
                    position=0,
                    node_id="trigger",
                    kind="trigger",
                    status="success",
                    output={"title": "hello"},
                ),
                ExecutionStep(
                    execution_id=run.id,
                    position=1,
                    node_id="cond_1",
                    kind="condition",
                    status="success",
                    input={"left": "hello"},
                    output={"result": "false"},
                ),
                ExecutionStep(
                    execution_id=run.id,
                    position=2,
                    node_id="node_3",
                    kind="reaction",
                    branch="if_false",
                    status="failed",
                    error="Discord refused the message (404).",
                    input={"message": "m"},
                ),
            ])

        await db.commit()

        page = await list_runs(
            "all", "7d", 1, 8, "", None, mine.id, db
        )

        assert [item["workflow_name"] for item in page["items"]] == ["Mine"]
        assert (
            page["total"],
            page["items"][0]["status"],
            page["items"][0]["duration_ms"],
        ) == (1, "failed", 2000)

        assert (
            await list_runs("all", "30d", 1, 8, "", None, mine.id, db)
        )["total"] == 1

        assert (
            await list_runs("all", "7d", 1, 8, "nothing", None, mine.id, db)
        )["total"] == 0

        assert (
            await list_runs("success", "7d", 1, 8, "", None, mine.id, db)
        )["total"] == 0

        assert (
            await list_runs(
                "all",
                "7d",
                1,
                8,
                "#" + str(page["items"][0]["number"]),
                None,
                mine.id,
                db,
            )
        )["total"] == 1

    await engine.dispose()
