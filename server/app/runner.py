import asyncio
import logging
import re
import ssl
import traceback
import uuid
from collections.abc import Callable
from dataclasses import dataclass, replace
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.engine import condition_is_true
from app.models import Execution, ExecutionStep, User
from app.registry import NodeContext, NodeError, Registry
from app.registry.nodes import REFERENCE
from app.tokens import token_for

logger = logging.getLogger("uvicorn.error")

TICK = 1.0  # seconds between two looks for pending runs
MAX_RUNS = 5  # at the same time
STEP_TIMEOUT = 30.0  # seconds a reaction has to answer
TOO_OLD = timedelta(hours=1)  # a run waiting longer is skipped, not executed late
INTERRUPTED = timedelta(minutes=10)  # a run "running" longer was cut by a restart


class MissingValue(Exception):
    """A reference has no value and the step's on_missing is "fail" or "skip"."""

    def __init__(self, reference: str) -> None:
        super().__init__(reference)
        self.reference = reference


KEY_PATH = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*\.[A-Za-z_][A-Za-z0-9_]*$")


def _as_reference(left: str) -> str:
    """The left side of a condition is a key path (`trigger.subject`), as the contract says;
    the braced form `{{ trigger.subject }}` is still accepted."""
    return "{{ " + left + " }}" if KEY_PATH.match(left) else left


def fill(text: str, outputs: dict[str, dict[str, str]], on_missing: str) -> str:
    """Replace each {{ step.key }} once: an inserted value is never read again."""

    def value(match) -> str:
        found = outputs.get(match[1], {}).get(match[2])
        if found is None:
            if on_missing == "empty":
                return ""
            raise MissingValue(f"{match[1]}.{match[2]}")
        return found

    return REFERENCE.sub(value, text)


@dataclass
class Outcome:
    status: str  # success or failed
    error: str | None
    total: int
    executed: int


class Runner:
    def __init__(
        self,
        registry: Registry,
        sessions: async_sessionmaker[AsyncSession],
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._registry = registry
        self._sessions = sessions
        self._clock = clock
        self._tls = ssl.create_default_context()

    async def run(self) -> None:
        """Until cancelled."""
        runs: set[asyncio.Task] = set()
        try:
            while True:
                try:
                    await self.close_interrupted()
                    for run_id in await self.claim(MAX_RUNS - len(runs)):
                        task = asyncio.create_task(self.execute(run_id))
                        runs.add(task)
                        task.add_done_callback(runs.discard)
                except Exception as error:  # the database is down: try again
                    logger.error("Pending runs not read: %s.", _describe(error))
                await asyncio.sleep(TICK)
        finally:
            for task in runs:
                task.cancel()
            await asyncio.gather(*runs, return_exceptions=True)

    async def claim(self, limit: int) -> list[uuid.UUID]:
        """Mark up to `limit` pending runs as running. Too old ones are skipped."""
        if limit <= 0:
            return []
        now = self._clock()
        async with self._sessions.begin() as database:
            pending = (
                select(Execution)
                .where(Execution.status == "pending")
                .order_by(Execution.created_at)
                .limit(limit)
                .with_for_update(skip_locked=True)
            )
            claimed = []
            for run in await database.scalars(pending):
                run.started_at = now
                if now - run.created_at > TOO_OLD:
                    run.status = "skipped"
                    run.finished_at = now
                    run.error = "Not executed: the event is more than an hour old."
                else:
                    run.status = "running"
                    claimed.append(run.id)
            return claimed

    async def close_interrupted(self) -> None:
        """A run still "running" long after it started was cut by a restart."""
        now = self._clock()
        async with self._sessions.begin() as database:
            await database.execute(
                update(Execution)
                .where(Execution.status == "running", Execution.started_at < now - INTERRUPTED)
                .values(status="failed", finished_at=now, error="Interrupted by a server restart.")
            )

    async def execute(self, run_id: uuid.UUID) -> None:
        """Run every step of one run. Never raises."""
        try:
            async with self._sessions() as database:
                run = await database.get_one(Execution, run_id)
                trigger = await database.scalar(
                    select(ExecutionStep).where(ExecutionStep.execution_id == run_id, ExecutionStep.position == 0)
                )
                language = await database.scalar(select(User.language).where(User.id == run.owner_id))
                outcome = await self._steps(database, run, trigger.output if trigger else {}, language or "fr")
                run.status = outcome.status
                run.error = outcome.error
                run.steps_total = outcome.total
                run.steps_executed = outcome.executed
                run.finished_at = self._clock()
                await database.commit()
        except Exception as error:
            logger.error("Run %s not executed: %s.", run_id, _describe(error))
            try:
                async with self._sessions.begin() as database:
                    await database.execute(
                        update(Execution)
                        .where(Execution.id == run_id)
                        .values(status="failed", finished_at=self._clock(), error="Internal error.")
                    )
            except Exception:
                pass  # closed by close_interrupted later

    async def _steps(self, database: AsyncSession, run: Execution, trigger: dict, language: str) -> Outcome:
        definition = run.definition
        outputs: dict[str, dict[str, str]] = {"trigger": trigger}
        position = 0
        executed = 0
        condition = definition.get("condition")
        planned = list(definition["reactions"]) + ([condition] if condition else [])

        async with httpx.AsyncClient(verify=self._tls) as http:
            context = NodeContext(now=self._clock(), http=http, language=language)

            async def step(node: dict, branch: str | None) -> str | None:
                """Execute and record one reaction; return an error that stops the run."""
                nonlocal position, executed
                position += 1
                started = self._clock()
                status, published, error, given = await self._reaction(context, node, outputs, run.owner_id)
                if status == "success":
                    outputs[node["id"]] = published
                if status != "skipped":
                    executed += 1
                database.add(
                    ExecutionStep(
                        execution_id=run.id, position=position, node_id=node["id"], kind="reaction",
                        branch=branch, status=status, input=given, output=published, error=error,
                        started_at=started, finished_at=self._clock(),
                    )
                )
                await database.flush()
                return error if status == "failed" else None

            def not_run(nodes: list[dict], kind: str = "reaction") -> None:
                nonlocal position
                for node in nodes:
                    position += 1
                    database.add(
                        ExecutionStep(
                            execution_id=run.id, position=position, node_id=node["id"], kind=kind,
                            status="not_run",
                        )
                    )

            for index, node in enumerate(definition["reactions"]):
                error = await step(node, None)
                if error:
                    not_run(definition["reactions"][index + 1 :])
                    if condition:
                        not_run([condition], "condition")
                    return Outcome("failed", f"{node['id']}: {error}", len(planned), executed)

            if not condition:
                return Outcome("success", None, len(planned), executed)

            left = fill(_as_reference(condition["left"]), outputs, "empty")
            right = fill(condition["right"], outputs, "empty")
            result = condition_is_true(left, condition["operator"], right)
            position += 1
            executed += 1
            now = self._clock()
            database.add(
                ExecutionStep(
                    execution_id=run.id, position=position, node_id=condition["id"], kind="condition",
                    status="success", input={"left": left, "operator": condition["operator"], "right": right},
                    output={"result": "true" if result else "false"}, started_at=now, finished_at=now,
                )
            )
            branch = "if_true" if result else "if_false"
            nodes = condition[branch]
            total = len(planned) + len(nodes)
            for index, node in enumerate(nodes):
                error = await step(node, branch)
                if error:
                    not_run(nodes[index + 1 :])
                    return Outcome("failed", f"{node['id']}: {error}", total, executed)
            return Outcome("success", None, total, executed)

    async def _reaction(
        self, context: NodeContext, node: dict, outputs: dict, owner_id: uuid.UUID | None = None
    ) -> tuple[str, dict[str, str], str | None, dict[str, str]]:
        """(status, outputs, error, parameters as sent)."""
        on_missing = node.get("on_missing", "fail")
        try:
            params = {name: fill(text, outputs, on_missing) for name, text in node.get("params", {}).items()}
        except MissingValue as missing:
            if on_missing == "skip":
                return "skipped", {}, None, {}
            return "failed", {}, f"No value for {{{{ {missing.reference} }}}}", {}
        reaction = self._registry.reaction(node["service"], node["name"])
        if reaction is None:
            return "failed", {}, f"Unknown reaction {node['service']}.{node['name']}", {}
        secret = {field.name for field in reaction.fields if field.secret}
        shown = {name: "(hidden)" if name in secret else value for name, value in params.items()}
        wrong = reaction.validate(params)
        if wrong:
            return "failed", {}, f"Wrong parameter {wrong[0].field}: {wrong[0].message.en}", shown
        try:
            if owner_id is not None:
                access_token = await token_for(self._sessions, self._registry, owner_id, node["service"], self._clock())
                context = replace(context, access_token=access_token)
            async with asyncio.timeout(STEP_TIMEOUT):
                published = await reaction.execute(context, params)
        except TimeoutError:
            return "failed", {}, "The service took too long to answer.", shown
        except NodeError as error:
            return "failed", {}, str(error), shown
        except Exception as error:
            logger.error("Reaction %s.%s failed: %s.", node["service"], node["name"], _describe(error))
            return "failed", {}, f"Unexpected error ({type(error).__name__}).", shown
        return "success", {key: str(value) for key, value in published.items()}, None, shown


def _describe(error: Exception) -> str:
    """Where an unexpected error comes from, without its message (it may hold user data)."""
    if isinstance(error, NodeError):
        return str(error)
    frames = traceback.extract_tb(error.__traceback__)
    place = f" at {frames[-1].filename}:{frames[-1].lineno}" if frames else ""
    return type(error).__name__ + place
