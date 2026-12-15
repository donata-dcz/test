import json
import re
import uuid
from datetime import UTC, datetime

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.models import Execution, HookEvent, User, Workflow, WorkflowStep
from app.models.workflow import definition_from_steps, steps_from_definition
from tests.postgres import SERVER_DIR, TEST_DATABASE_URL, needs_postgres, upgrade, wipe

pytestmark = [needs_postgres, pytest.mark.anyio]

WORKFLOW_MODEL_DOC = SERVER_DIR.parent / "docs" / "developer" / "WorkflowModel.md"


def doc_examples() -> list[dict]:
    blocks = re.findall(r"```json\n(.*?)```", WORKFLOW_MODEL_DOC.read_text(), re.S)
    return [json.loads(block) for block in blocks if '"trigger"' in block and "$schema" not in block]


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture(scope="module")
def migrated():
    import asyncio

    asyncio.run(wipe())
    upgrade()


@pytest.fixture
async def db(migrated):
    engine = create_async_engine(TEST_DATABASE_URL)
    async with AsyncSession(engine, expire_on_commit=False) as session:
        yield session
    await engine.dispose()


async def new_user(db: AsyncSession) -> User:
    suffix = uuid.uuid4().hex[:8]
    user = User(username=f"user_{suffix}", email=f"{suffix}@example.com")
    db.add(user)
    await db.commit()
    return user


async def new_workflow(db: AsyncSession, definition: dict) -> Workflow:
    owner = await new_user(db)
    workflow = Workflow(owner_id=owner.id, name=definition["name"], description=definition["description"])
    workflow.steps = steps_from_definition(definition)
    db.add(workflow)
    await db.commit()
    return workflow


async def rejected(db: AsyncSession, row) -> bool:
    db.add(row)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        return True
    return False


async def test_doc_examples_are_stored_and_read_back_unchanged(db):
    examples = doc_examples()
    assert len(examples) >= 2
    for definition in examples:
        workflow = await new_workflow(db, definition)
        db.expunge_all()
        stored = await db.get(Workflow, workflow.id)
        steps = (await db.scalars(select(WorkflowStep).where(WorkflowStep.workflow_id == workflow.id))).all()
        assert definition_from_steps(stored, list(steps)) == definition


async def test_structure_rules_are_enforced_by_the_database(db):
    workflow_id = (await new_workflow(db, doc_examples()[1])).id  # has a condition

    def step(**fields):
        values = {"workflow_id": workflow_id, "service": "discord", "name": "post_message"}
        return WorkflowStep(**{**values, **fields})

    # A second trigger, a second condition, a duplicate id.
    assert await rejected(db, step(node_id="trigger", kind="trigger", branch="main", position=0))
    assert await rejected(
        db,
        step(node_id="cond_1", kind="condition", branch="main", position=9, service=None, name=None,
             condition_left="trigger.title", condition_operator="equals", condition_right="x"),
    )
    assert await rejected(db, step(node_id="node_2", kind="reaction", branch="main", position=9))
    # A condition inside a branch (nesting), a malformed id, an unknown operator.
    assert await rejected(
        db,
        step(node_id="cond_1", kind="condition", branch="if_true", position=9, service=None, name=None,
             condition_left="trigger.title", condition_operator="equals", condition_right="x"),
    )
    assert await rejected(db, step(node_id="step_9", kind="reaction", branch="main", position=9))
    assert await rejected(db, step(node_id="node_9", kind="reaction", branch="main", position=9, on_missing="ignore"))
    # A valid extra reaction is accepted.
    assert not await rejected(db, step(node_id="node_9", kind="reaction", branch="if_false", position=1))


async def test_emails_and_usernames_are_unique_ignoring_case(db):
    user = await new_user(db)
    username, email = user.username, user.email
    assert await rejected(db, User(username="other", email=email.upper()))
    assert await rejected(db, User(username=username.upper(), email="other@example.com"))


async def test_a_hook_event_is_recorded_once(db):
    workflow = await new_workflow(db, doc_examples()[0])
    record = (
        insert(HookEvent)
        .values(workflow_id=workflow.id, event_key="github:star:42")
        .on_conflict_do_nothing(index_elements=["workflow_id", "event_key"])
        .returning(HookEvent.id)
    )
    first = (await db.execute(record)).scalar_one_or_none()
    again = (await db.execute(record)).scalar_one_or_none()
    await db.commit()
    assert first is not None and again is None
    count = select(func.count()).select_from(HookEvent).where(HookEvent.workflow_id == workflow.id)
    assert await db.scalar(count) == 1


async def test_history_query_uses_its_index(db):
    workflow = await new_workflow(db, doc_examples()[0])
    await db.execute(text("SET LOCAL enable_seqscan = off"))
    plan = (
        await db.execute(
            text(
                "EXPLAIN SELECT id FROM executions WHERE owner_id = :owner"
                " ORDER BY created_at DESC LIMIT 20"
            ),
            {"owner": workflow.owner_id},
        )
    ).scalars().all()
    assert "ix_executions_owner_id_created_at" in "\n".join(plan)


async def test_deleting_a_user_deletes_their_data(db):
    workflow = await new_workflow(db, doc_examples()[0])
    db.add(
        Execution(
            workflow_id=workflow.id,
            owner_id=workflow.owner_id,
            workflow_version=1,
            definition=doc_examples()[0],
            origin_source="github",
            origin_identifier="star:1",
            origin_received_at=datetime.now(UTC),
        )
    )
    await db.commit()
    await db.execute(User.__table__.delete().where(User.id == workflow.owner_id))
    await db.commit()
    for model in (Workflow, WorkflowStep, Execution):
        column = model.owner_id if model is not WorkflowStep else model.workflow_id
        value = workflow.owner_id if model is not WorkflowStep else workflow.id
        assert await db.scalar(select(func.count()).select_from(model).where(column == value)) == 0
