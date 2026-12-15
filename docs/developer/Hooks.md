# Hooks: scheduler and de-duplication

A hook watches the trigger of one enabled workflow. The scheduler
(`server/app/scheduler.py`) runs all the hooks by itself, inside the server,
with no client open. For each new event it creates one **pending run**.

## How it works

Every 2 seconds, and separately for each service:

| Step | What happens | If the server dies here |
|------|--------------|-------------------------|
| 1. Claim | The hooks that are due (`hook_states.next_check_at`) are taken with `FOR UPDATE SKIP LOCKED`, and their next check is pushed 90 seconds away: the **lease** | The hook is due again after the lease |
| 2. Poll | The connector looks for new events, with no transaction open | Same: nothing was recorded |
| 3. Record | **One transaction** saves the events, their pending runs, the cursor and the next check | All of it is saved, or none of it |

Nothing useful is kept in memory, so a restart needs no recovery step.

## No double fire

Three protections, from the first to the last:

1. the **cursor** (`hook_states.cursor`): a connector only returns what is new;
2. the **lease**: two schedulers never hold the same hook, and an answer that
   arrives after its lease is ignored;
3. the **unique constraint** on `hook_events (workflow_id, event_key)`: an
   event that comes back anyway is never recorded twice.

The run is created in the same transaction as its event. One cannot exist
without the other: no event is lost, none starts two runs.

| Situation | Result |
|-----------|--------|
| Workflow created or enabled | Watched from now on, the past is not replayed |
| Server stopped for a while | On restart, each connector catches up once: the timer fires its latest missed time, RSS returns the items that are new and still in the feed |
| Workflow paused, then enabled | What happened during the pause is not replayed |
| Trigger changed | The position is forgotten: the items already in the new feed do not fire |
| Another field changed | The position is kept |

## Poll interval

Each trigger type declares `poll_interval`, in seconds: 300 by default, 15 for
the timer. The `POLL_INTERVALS` setting changes it without touching the code:

```sh
POLL_INTERVALS={"rss.new_item":60,"timer.daily":5}
```

An unknown trigger name or a value under 1 stops the server at start-up. An
event is detected at the latest one interval after it happens, plus 2 seconds.

## One broken connector does not block the others

- Each service has its own loop and at most 10 polls at a time. A service that
  hangs only uses its own places.
- A poll is cut after 45 seconds.
- An error stays with its hook. The cursor is kept, so no event is missed, and
  the wait doubles after each failure, up to one hour. The first success resets it.
- The reason is in `hook_states.last_error` and `consecutive_failures`. The
  details of an unexpected error are never stored or logged, because they may
  hold a user's data.

**Limit.** All connectors share one process. A connector that blocks Python
itself (a long computation, `time.sleep`) would stop the others: a connector
must only wait with `await`.

## What the workflow engine receives

For each event, in `executions`: a row with `status = 'pending'`, the
definition of the workflow at that time and the origin of the event. In
`execution_steps`: the `trigger` step, whose `output` holds the values behind
`{{ trigger.key }}`. The engine takes pending runs and executes their steps.

## Why not something else

| Option | Why not |
|--------|---------|
| Celery or another queue with a broker | One more service to run and to keep consistent with the database, for work that PostgreSQL already stores |
| APScheduler | It plans the calls, but the cursor, the de-duplication and the single transaction would still be ours to write |
| Webhooks sent by the providers | They need a public address and do not exist for every service (RSS, timer) |

## Tests

`server/tests/test_scheduler.py` runs on a real PostgreSQL (see
`server/README.md`), with fake connectors and a fake clock.

| Criterion | Test |
|-----------|------|
| No double fire after a restart | `test_no_double_fire_after_a_restart`, `test_a_crash_neither_loses_nor_doubles_an_event` |
| Interval per trigger type | `test_the_interval_is_the_one_of_the_trigger_type`, `tests/test_scheduler_settings.py` |
| A broken connector does not block the others | `test_broken_connectors_do_not_block_the_others` |
