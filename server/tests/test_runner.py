"""The runner on a real PostgreSQL, with fake reactions and a fake clock."""

import asyncio
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app import runner as runner_module
from app.models import Execution, ExecutionStep, User, Workflow
from app.registry import Field, NodeError, Output, ParamError, ReactionNode, Registry, Service, Text
from app.runner import Runner, fill
from tests.postgres import TEST_DATABASE_URL, needs_postgres, upgrade, wipe

T = Text(fr="x", en="x")


def test_references_are_filled_once_with_or_without_spaces():
    outputs = {"trigger": {"title": "{{ trigger.secret }}", "secret": "s3cret"}}
    assert fill("A {{trigger.title}} B {{ trigger.title }}", outputs, "fail") == (
        "A {{ trigger.secret }} B {{ trigger.secret }}"
    )
    assert fill("[{{ trigger.none }}]", outputs, "empty") == "[]"


class Post(ReactionNode):
    """Records what it sends, like Discord."""

    name = "post"
    description = T
    fields = (Field("url", T, secret=True), Field("message", T, type="textarea"))
    outputs = (Output("message_id", T),)

    def __init__(self):
        self.sent: list[str] = []
        self.error: Exception | None = None
        self.hang = False

    def check(self, params):
        return [] if params["url"].startswith("https://") else [ParamError("url", "V-X", T)]

    async def execute(self, context, params):
        if self.hang:
            await asyncio.Event().wait()
        if self.error:
            raise self.error
        self.sent.append(params["message"])
        return {"message_id": str(len(self.sent))}

pytestmark = [needs_postgres, pytest.mark.anyio]


@pytest.fixture(scope="module")
def migrated():
    asyncio.run(wipe())
    upgrade()


class World:
    def __init__(self, sessions):
        self.sessions = sessions
        self.post = Post()
        self.registry = Registry()
        self.registry.register(Service(name="chat", title=T, description=T, auth="none", reactions=(self.post,)))
        self.now = datetime.now(UTC)

    def runner(self) -> Runner:
        return Runner(self.registry, self.sessions, clock=lambda: self.now)

    async def pending(self, reactions, condition=None, trigger=None, created=None) -> uuid.UUID:
        definition = {"name": "W", "description": "", "trigger": {"id": "trigger"}, "reactions": reactions, "condition": condition}
        async with self.sessions.begin() as db:
            suffix = uuid.uuid4().hex[:8]
            user = User(username=suffix, email=f"{suffix}@example.com")
            db.add(user)
            await db.flush()
            workflow = Workflow(owner_id=user.id, name="W", description="")
            db.add(workflow)
            await db.flush()
            run = Execution(
                id=uuid.uuid4(), workflow_id=workflow.id, owner_id=user.id, workflow_version=1, definition=definition,
                origin_source="test", origin_identifier=suffix, origin_received_at=self.now,
            )
            if created:
                run.created_at = created
            db.add(run)
            await db.flush()
            db.add(ExecutionStep(execution_id=run.id, position=0, node_id="trigger", kind="trigger", status="success", output=trigger or {"title": "Hello"}))
            return run.id

    async def go(self, runner=None):
        runner = runner or self.runner()
        await asyncio.gather(*(runner.execute(run_id) for run_id in await runner.claim(100)))

    async def run(self, run_id):
        async with self.sessions() as db:
            run = await db.get(Execution, run_id)
            steps = list(await db.scalars(select(ExecutionStep).where(ExecutionStep.execution_id == run_id).order_by(ExecutionStep.position)))
        return run, steps


def reaction(node_id, message, on_missing="fail", url="https://chat.example/hook"):
    return {"id": node_id, "service": "chat", "name": "post", "params": {"url": url, "message": message}, "on_missing": on_missing}


@pytest.fixture
async def world(migrated):
    engine = create_async_engine(TEST_DATABASE_URL)
    async with engine.begin() as connection:
        await connection.execute(User.__table__.delete())
    yield World(async_sessionmaker(engine, expire_on_commit=False))
    await engine.dispose()


async def test_a_run_sends_its_messages_with_the_trigger_values(world):
    run_id = await world.pending([reaction("node_2", "New: {{ trigger.title }}"), reaction("node_3", "Id {{ node_2.message_id }}")])
    await world.go()
    run, steps = await world.run(run_id)
    assert world.post.sent == ["New: Hello", "Id 1"]
    assert (run.status, run.steps_total, run.steps_executed, run.error) == ("success", 2, 2, None)
    assert [(s.node_id, s.status) for s in steps] == [("trigger", "success"), ("node_2", "success"), ("node_3", "success")]
    assert steps[1].input == {"url": "(hidden)", "message": "New: Hello"}  # secrets are not stored


async def test_the_condition_chooses_the_branch(world):
    condition = {
        "id": "cond_1", "left": "{{ trigger.title }}", "operator": "contains", "right": "release",
        "if_true": [reaction("node_3", "release")], "if_false": [reaction("node_4", "other")],
    }
    first = await world.pending([reaction("node_2", "always")], condition, {"title": "Python release"})
    second = await world.pending([reaction("node_2", "always")], condition, {"title": "Interview"})
    await world.go()
    assert sorted(world.post.sent) == sorted(["always", "release", "always", "other"])
    run, steps = await world.run(first)
    assert (run.status, run.steps_total, [s.node_id for s in steps]) == ("success", 3, ["trigger", "node_2", "cond_1", "node_3"])
    assert steps[2].output == {"result": "true"} and steps[3].branch == "if_true"
    run, steps = await world.run(second)
    assert [s.node_id for s in steps][-1] == "node_4" and steps[2].output == {"result": "false"}


async def test_the_left_side_of_a_condition_is_a_key_path(world):
    condition = {
        "id": "cond_1", "left": "trigger.title", "operator": "contains", "right": "release",
        "if_true": [reaction("node_3", "release")], "if_false": [reaction("node_4", "other")],
    }
    run_id = await world.pending([reaction("node_2", "always")], condition, {"title": "Python release"})
    await world.go()
    run, steps = await world.run(run_id)
    assert steps[2].input["left"] == "Python release" and steps[-1].node_id == "node_3"


async def test_a_failing_step_stops_the_run(world):
    world.post.error = NodeError("Discord answered 404.")
    run_id = await world.pending([reaction("node_2", "a"), reaction("node_3", "b")])
    await world.go()
    run, steps = await world.run(run_id)
    assert (run.status, run.error, run.steps_executed) == ("failed", "node_2: Discord answered 404.", 1)
    assert [(s.node_id, s.status) for s in steps[1:]] == [("node_2", "failed"), ("node_3", "not_run")]


async def test_missing_values_follow_on_missing(world):
    run_id = await world.pending(
        [
            reaction("node_2", "[{{ trigger.none }}]", "empty"),
            reaction("node_3", "{{ trigger.none }}", "skip"),
            reaction("node_4", "{{ node_3.message_id }}", "fail"),
        ]
    )
    await world.go()
    run, steps = await world.run(run_id)
    assert world.post.sent == ["[]"]
    assert [s.status for s in steps[1:]] == ["success", "skipped", "failed"]
    assert run.status == "failed" and "node_3.message_id" in run.error


async def test_wrong_parameters_and_unknown_reactions_fail_clearly(world):
    wrong = await world.pending([reaction("node_2", "x", url="http://nope")])
    unknown = await world.pending([{"id": "node_2", "service": "gone", "name": "post", "params": {}}])
    await world.go()
    assert "Wrong parameter url" in (await world.run(wrong))[0].error
    assert "Unknown reaction gone.post" in (await world.run(unknown))[0].error
    assert world.post.sent == []


async def test_a_reaction_that_never_answers_is_cut(world, monkeypatch):
    monkeypatch.setattr(runner_module, "STEP_TIMEOUT", 0.05)
    world.post.hang = True
    run_id = await world.pending([reaction("node_2", "x")])
    await world.go()
    assert "too long" in (await world.run(run_id))[0].error


async def test_a_run_is_executed_once_even_with_two_runners(world):
    for _ in range(6):
        await world.pending([reaction("node_2", "once")])
    await asyncio.gather(world.go(world.runner()), world.go(world.runner()), world.go(world.runner()))
    assert world.post.sent == ["once"] * 6
    await world.go()
    assert len(world.post.sent) == 6


async def test_old_events_are_not_sent_late(world):
    run_id = await world.pending([reaction("node_2", "late")], created=world.now - timedelta(hours=2))
    await world.go()
    run, _ = await world.run(run_id)
    assert (run.status, world.post.sent) == ("skipped", [])


async def test_a_run_cut_by_a_restart_is_closed_not_replayed(world):
    run_id = await world.pending([reaction("node_2", "x")])
    dead = world.runner()
    assert await dead.claim(10) == [run_id]  # then the server dies
    world.now += timedelta(minutes=11)
    survivor = world.runner()
    await survivor.close_interrupted()
    await world.go(survivor)
    run, _ = await world.run(run_id)
    assert (run.status, run.error, world.post.sent) == ("failed", "Interrupted by a server restart.", [])
