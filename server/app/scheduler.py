"""The hook scheduler: watches the trigger of every enabled workflow, by itself.

It runs inside the server, with no client open. Everything it must remember is
in the database, never in memory, so a restart resumes where it stopped:

1. claim: take the hooks whose `next_check_at` has passed, and push that time
   by LEASE. No other scheduler takes them meanwhile, and a hook whose
   scheduler died is simply due again once the lease is over;
2. poll: ask the connector for new events, outside of any transaction;
3. record: in ONE transaction, save the new events, their pending runs, the
   cursor and the next check. A crash leaves all of it or none of it.

`hook_events` is unique on (workflow_id, event_key): an event that is polled
twice is recorded once. See docs/developer/Hooks.md.
"""

import asyncio
import hashlib
import logging
import ssl
import traceback
import uuid
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
from sqlalchemy import delete, literal, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models import Execution, ExecutionStep, HookEvent, HookState, User, Workflow, WorkflowStep
from app.models.workflow import definition_from_steps
from app.registry import Event, NodeContext, NodeError, PollResult, Registry, Service
from app.tokens import token_for

logger = logging.getLogger("uvicorn.error")

TICK = 2.0  # seconds between two looks at the database
POLL_TIMEOUT = 45.0  # seconds a connector has to answer
LEASE = timedelta(seconds=2 * POLL_TIMEOUT)
MAX_POLLS_PER_SERVICE = 10  # at the same time
MAX_BACKOFF = timedelta(hours=1)
MAX_KEY = 255  # hook_events.event_key


class SchedulerError(Exception):
    """A wrong setting. Raised at start-up, so the server does not start."""


@dataclass(frozen=True)
class Claim:
    """A hook this scheduler may poll until `lease`."""

    workflow_id: uuid.UUID
    lease: datetime
    cursor: dict[str, Any]
    service: str
    action: str
    params: dict[str, str]
    language: str
    owner_id: uuid.UUID | None = None


def poll_intervals(registry: Registry, overrides: Mapping[str, int]) -> dict[tuple[str, str], timedelta]:
    """Seconds between two polls of each trigger type: the connector's, or the setting's."""
    intervals = {
        f"{service.name}.{action.name}": action.poll_interval
        for service in registry.services()
        for action in service.actions
    }
    for name, seconds in overrides.items():
        if name not in intervals:
            raise SchedulerError(f"POLL_INTERVALS: unknown trigger {name!r}. Known: {', '.join(intervals)}.")
        if seconds < 1:
            raise SchedulerError(f"POLL_INTERVALS: {name} must be at least 1 second.")
    merged = {**intervals, **overrides}
    return {tuple(name.split(".")): timedelta(seconds=seconds) for name, seconds in merged.items()}


async def forget_position(database: AsyncSession, workflow_id: uuid.UUID) -> None:
    """Start watching from now on: after the trigger changed, or a pause.

    The caller commits. Events already seen stay in `hook_events`.
    """
    await database.execute(delete(HookState).where(HookState.workflow_id == workflow_id))


class Scheduler:
    def __init__(
        self,
        registry: Registry,
        sessions: async_sessionmaker[AsyncSession],
        overrides: Mapping[str, int] | None = None,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._registry = registry
        self._sessions = sessions
        self._intervals = poll_intervals(registry, overrides or {})
        self._clock = clock
        self._tls = ssl.create_default_context()

    async def run(self) -> None:
        """Until cancelled. One independent loop per service: a service that
        fails or hangs only uses its own slots."""
        services = [service for service in self._registry.services() if service.actions]
        await asyncio.gather(*(self._watch(service) for service in services))

    async def _watch(self, service: Service) -> None:
        polls: set[asyncio.Task] = set()
        try:
            while True:
                try:
                    for claim in await self.claim(service.name, MAX_POLLS_PER_SERVICE - len(polls)):
                        poll = asyncio.create_task(self.check(claim))
                        polls.add(poll)
                        poll.add_done_callback(polls.discard)
                except Exception as error:  # the database is down: try again
                    logger.error("Hooks of %s not read: %s.", service.name, _describe(error))
                await asyncio.sleep(TICK)
        finally:
            for poll in polls:
                poll.cancel()
            await asyncio.gather(*polls, return_exceptions=True)

    async def claim(self, service: str, limit: int) -> list[Claim]:
        """Take up to `limit` due hooks of a service."""
        if limit <= 0:
            return []
        now = self._clock()
        lease = now + LEASE
        watched = (WorkflowStep.kind == "trigger", WorkflowStep.service == service, Workflow.enabled)
        async with self._sessions.begin() as database:
            # A workflow that was just created or enabled has no state yet.
            new = (
                select(Workflow.id, literal(now))
                .join(WorkflowStep)
                .outerjoin(HookState, HookState.workflow_id == Workflow.id)
                .where(*watched, HookState.workflow_id.is_(None))
            )
            await database.execute(
                insert(HookState).from_select(["workflow_id", "next_check_at"], new).on_conflict_do_nothing()
            )
            due = (
                select(HookState, WorkflowStep, User.language, Workflow.owner_id)
                .join(Workflow, Workflow.id == HookState.workflow_id)
                .join(WorkflowStep, WorkflowStep.workflow_id == Workflow.id)
                .join(User, User.id == Workflow.owner_id)
                .where(*watched, HookState.next_check_at <= now)
                .order_by(HookState.next_check_at)
                .limit(limit)
                .with_for_update(of=HookState, skip_locked=True)
            )
            claims = []
            for state, trigger, language, owner_id in (await database.execute(due)).all():
                state.next_check_at = lease
                claims.append(
                    Claim(state.workflow_id, lease, state.cursor, service, trigger.name, trigger.params, language, owner_id)
                )
            return claims

    async def check(self, claim: Claim) -> None:
        """Poll one hook and record the outcome. Never raises: a failure stays with its hook."""
        try:
            try:
                await self._record(claim, await self._poll(claim))
            except Exception as error:
                await self._record_failure(claim, error)
        except Exception as error:
            # Nothing was saved, so nothing is lost: the hook is due again after the lease.
            logger.error("Hook of workflow %s not recorded: %s.", claim.workflow_id, _describe(error))

    async def _poll(self, claim: Claim) -> PollResult:
        action = self._registry.action(claim.service, claim.action)
        if action is None:
            raise NodeError(f"Unknown trigger {claim.service}.{claim.action}")
        wrong = action.validate(claim.params)
        if wrong:
            raise NodeError(f"Wrong parameter {wrong[0].field}: {wrong[0].message.en}")
        # A client per poll, so that cookies never pass from one user to another.
        access_token = None
        if claim.owner_id is not None:
            access_token = await token_for(self._sessions, self._registry, claim.owner_id, claim.service, self._clock())
        async with httpx.AsyncClient(verify=self._tls) as http:
            context = NodeContext(now=self._clock(), http=http, language=claim.language, access_token=access_token)
            try:
                async with asyncio.timeout(POLL_TIMEOUT):
                    return await action.poll(context, claim.params, claim.cursor)
            except TimeoutError as error:
                raise NodeError("The service took too long to answer", retryable=True) from error

    async def _record(self, claim: Claim, result: PollResult) -> None:
        async with self._sessions.begin() as database:
            state = await self._claimed_state(database, claim)
            if state is None:
                return
            if result.events:
                await self._start_runs(database, claim, result.events)
            now = self._clock()
            state.cursor = result.cursor
            state.last_checked_at = now
            state.next_check_at = now + self._intervals[claim.service, claim.action]
            state.consecutive_failures = 0
            state.last_error = None

    async def _record_failure(self, claim: Claim, error: Exception) -> None:
        """Keep the cursor, so no event is missed, and wait longer after each failure."""
        message = str(error) if isinstance(error, NodeError) else f"Unexpected error ({type(error).__name__})"
        async with self._sessions.begin() as database:
            state = await self._claimed_state(database, claim)
            if state is None:
                return
            now = self._clock()
            interval = self._intervals.get((claim.service, claim.action), MAX_BACKOFF)
            delay = interval * 2 ** min(state.consecutive_failures, 12)
            state.last_checked_at = now
            state.next_check_at = now + max(interval, min(delay, MAX_BACKOFF))
            state.consecutive_failures += 1
            state.last_error = _storable(message)
        logger.warning(
            "Trigger %s.%s of workflow %s failed: %s.",
            claim.service, claim.action, claim.workflow_id, _describe(error),
        )

    async def _claimed_state(self, database: AsyncSession, claim: Claim) -> HookState | None:
        """The locked state, or None when this poll no longer counts: the workflow
        was edited, paused or deleted meanwhile, or the lease went to another scheduler."""
        return await database.scalar(
            select(HookState)
            .join(Workflow, Workflow.id == HookState.workflow_id)
            .where(
                HookState.workflow_id == claim.workflow_id,
                HookState.next_check_at == claim.lease,
                Workflow.enabled,
            )
            .with_for_update()
        )

    async def _start_runs(self, database: AsyncSession, claim: Claim, events: list[Event]) -> None:
        """One pending run per event never seen before, for the workflow engine to execute."""
        workflow = await database.get_one(Workflow, claim.workflow_id)
        steps = await database.scalars(select(WorkflowStep).where(WorkflowStep.workflow_id == workflow.id))
        definition = definition_from_steps(workflow, list(steps))
        for event in events:
            key = _event_key(event.key)
            event_id = await database.scalar(
                insert(HookEvent)
                .values(workflow_id=workflow.id, event_key=key)
                .on_conflict_do_nothing(index_elements=["workflow_id", "event_key"])
                .returning(HookEvent.id)
            )
            if event_id is None:
                continue  # already seen
            now = self._clock()
            run = Execution(
                id=uuid.uuid4(),
                workflow_id=workflow.id,
                owner_id=workflow.owner_id,
                hook_event_id=event_id,
                workflow_version=workflow.version,
                definition=definition,
                event=_storable(event.summary.get(claim.language))[:255],
                origin_source=claim.service,
                origin_identifier=key,
                origin_received_at=now,
            )
            database.add(run)
            await database.flush()
            # What `{{ trigger.key }}` refers to in this run.
            database.add(
                ExecutionStep(
                    execution_id=run.id,
                    position=0,
                    node_id="trigger",
                    kind="trigger",
                    status="success",
                    input=claim.params,
                    output={name: _storable(value) for name, value in event.outputs.items()},
                    started_at=now,
                    finished_at=now,
                )
            )


def _event_key(key: str) -> str:
    key = _storable(key)
    return key if len(key) <= MAX_KEY else hashlib.sha256(key.encode()).hexdigest()


def _storable(value: str) -> str:
    """PostgreSQL refuses the NUL character in texts."""
    return value.replace("\x00", "")


def _describe(error: Exception) -> str:
    """For the logs: where an unexpected error comes from, without its message,
    which may hold a user's data."""
    if isinstance(error, NodeError):
        return str(error)
    frames = traceback.extract_tb(error.__traceback__)
    place = f" at {frames[-1].filename}:{frames[-1].lineno}" if frames else ""
    return type(error).__name__ + place
