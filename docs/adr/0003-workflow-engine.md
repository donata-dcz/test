# ADR 0003: Workflow engine inside the server, fed by a PostgreSQL run queue

- **Status:** accepted
- **Date:** 2026-12-22
- **Scope:** application server, workflow engine

## Context

The server must run workflows by itself, with no client open. A hook detects
an event ([Hooks](../developer/Hooks.md)), then the engine runs the reactions
in order, evaluates the condition and runs one of its two branches
([Workflow model](../developer/WorkflowModel.md)). Each run and each step must
be kept for the history (the planned `GET /runs`).

Requirements:

- a run must survive a restart of the server: none lost, none executed twice;
- a slow or broken service must not block the other runs;
- the history must show what each step received and returned, without secrets;
- the project runs with `docker compose up` and no extra configuration.

## Options

| Option | Restart safety | Extra service | Fit |
|--------|----------------|---------------|-----|
| Runs as rows of `executions` (status `pending`), taken by a loop inside the server | The state is in the database, in the same transaction as the event | None | The history tables are also the queue |
| Celery or RQ with Redis or RabbitMQ | Depends on the broker settings; the broker and the database must agree | A broker, and a worker process | The history would still be written in PostgreSQL |
| Temporal or another workflow platform | Built in | A cluster of its own | Much larger than a linear chain with one condition |
| Run the reactions directly in the scheduler, right after the poll | A crash between the poll and the end of the run loses or doubles it | None | Mixes detection and execution: a slow reaction delays every hook of its service |
| An in-memory queue (`asyncio.Queue`) | Lost on restart | None | Too fragile |

## Decision

The engine is the **runner** (`server/app/runner.py`), a loop started with the
server, next to the scheduler. PostgreSQL is its queue.

1. **Enqueue.** The scheduler writes one `executions` row with status
   `pending` per new event. It writes it in the same transaction as the event,
   with a copy of the workflow definition at that time and the trigger's
   outputs as step 0. Editing the workflow later does not change runs already
   queued.
2. **Claim.** Every second, the runner takes up to 5 pending runs, oldest
   first, with `FOR UPDATE SKIP LOCKED`, and marks them `running`. Two servers
   never take the same run. A run waiting for more than one hour is marked
   `skipped`, not executed late.
3. **Execute.** The steps run one after the other: the reactions, then the
   condition, then the chosen branch. References (`{{ step.key }}`) are
   replaced as text, in one pass, with no evaluation. Each reaction has 30
   seconds.
4. **Record.** Each step gets an `execution_steps` row: its status, its input
   (secret fields shown as `(hidden)`), its outputs and its error. The first
   failing step stops the run, and the steps after it are recorded as
   `not_run`.
5. **Recover.** A run still `running` 10 minutes after it started was cut by a
   restart: it is marked `failed` and is not run again.

## Consequences

- No broker to install, configure or keep consistent with the database. The
  history is a by-product of execution, not a copy.
- A run is never executed twice. The price is that a run cut by a restart
  ends `failed` instead of resuming, and a reaction that was in flight may
  have reached the service.
- At most 5 runs at a time per server, each reaction limited to 30 seconds. A
  hanging service delays at most its own runs.
- All runs share the server process. A reaction that blocks Python itself,
  instead of waiting with `await`, would stall the others. Connectors must stay
  asynchronous.
- A failed step is not retried yet. `NodeError` already tells whether a retry
  may succeed (`retryable`); the retry policy belongs to ENG-RETRY.
- `/healthz` reports the runner as `down` if its loop stops.
- More throughput later means more server replicas, which `SKIP LOCKED`
  already allows, or moving the runner into its own process with the same
  code. Neither changes the data model.
