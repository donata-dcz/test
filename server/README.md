# AREA server

Application server of AREA: FastAPI (Python 3.12) and PostgreSQL. See
[`docs/project/technical-choices/Server.md`](../docs/project/technical-choices/Server.md)
for the reasons behind the stack.

## Run it

With Docker, from the repository root (no configuration needed, see
`.env.example` to change something):

```sh
docker compose up --build           # the whole product
docker compose up --build server    # only the server and its database
```

Locally, with a PostgreSQL already running:

```sh
cd server
python3.12 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
.venv/bin/uvicorn app.main:app --reload --port 8080
```

| URL | Content |
|-----|---------|
| <http://localhost:8080/docs> | Browsable OpenAPI interface |
| <http://localhost:8080/openapi.json> | OpenAPI description (the contract with the clients) |
| <http://localhost:8080/about.json> | Service catalogue, in the subject's format |
| <http://localhost:8080/services> | Same catalogue, for the clients (labels follow `Accept-Language`) |
| <http://localhost:8080/healthz> | State of each dependency (see [Health](#health)), `503` if one is down |

## Database and migrations

The schema is managed with Alembic, in `migrations/versions/`. The Docker image
runs `alembic upgrade head` before starting, so `docker compose up` always
serves an up-to-date schema. Running it again does nothing.

| Table | Content |
|-------|---------|
| `users` | Accounts; email and username are unique ignoring case |
| `credentials` | Local password hash, one per user (absent for a Google-only account) |
| `identities` | Links to external identity providers (Google OIDC) |
| `service_connections` | Services connected by a user, with encrypted OAuth2 tokens |
| `workflows` | Owner, name, enabled state, version |
| `workflow_steps` | Trigger, reactions and condition, one row each ([workflow model](../docs/developer/WorkflowModel.md)) |
| `hook_states` | Cursor and next check time of each workflow's hook |
| `hook_events` | Events already seen; `(workflow_id, event_key)` is unique, for de-duplication |
| `executions` | Runs, with a snapshot of the definition they executed |
| `execution_steps` | Input, output and status of each step of a run |

Commands, from `server/` with `DATABASE_URL` set:

```sh
.venv/bin/alembic upgrade head                             # apply every migration
.venv/bin/alembic revision --autogenerate -m "add x to y"  # after changing app/models
.venv/bin/alembic downgrade -1                             # undo the last one
```

Review every generated migration before committing it: autogenerate does not
see renamed columns and may miss changes to CHECK constraints.

## Health

`GET /healthz` gives one state per dependency. Each check has 3 seconds to
answer, then counts as `down`.

| Check | `ok` when | `disabled` when |
|-------|-----------|-----------------|
| `database` | PostgreSQL answers `SELECT 1` | never |
| `scheduler` | The hook loop is running | `SCHEDULER_ENABLED=false` |
| `runner` | The loop that executes pending runs is running | `SCHEDULER_ENABLED=false` |
| `smtp` | The SMTP server accepts a connection (no login, nothing sent) | `SMTP_USER` or `SMTP_PASSWORD` is empty |

The answer is `200` with `status: "ok"`, or `503` with `status: "down"` as soon
as one check is `down`. The Docker image runs the same request every 30
seconds (`HEALTHCHECK`): `docker compose ps` shows the server `unhealthy` after
three failures in a row.

## Hooks

The scheduler starts with the server and watches the enabled workflows: see
[Hooks](../docs/developer/Hooks.md). It needs PostgreSQL with the migrations
applied. `SCHEDULER_ENABLED=false` turns it off.

## Tests

```sh
.venv/bin/pytest
.venv/bin/pip-audit -r requirements.txt
```

Tests that need PostgreSQL (migrations, constraints, indexes) are skipped
unless `TEST_DATABASE_URL` names a database they are allowed to wipe:

```sh
docker run -d --rm --name area-pg-test -p 127.0.0.1:55432:5432 \
  -e POSTGRES_USER=area -e POSTGRES_PASSWORD=area -e POSTGRES_DB=area_test postgres:16.4-alpine
TEST_DATABASE_URL=postgresql+asyncpg://area:area@127.0.0.1:55432/area_test .venv/bin/pytest
```

The CI runs them against a PostgreSQL service.

## Where things go

| Need | Place |
|------|-------|
| A new group of routes | `app/routers/<domain>.py`, included in `app/main.py` |
| A setting | `app/config.py`, read from the environment; documented in `.env.example` |
| A database model | `app/models/`, imported in `app/models/__init__.py`, then a migration |
| A database session in a route | `session: AsyncSession = Depends(get_session)` |
| A new service, Action or REAction | `app/connectors/<service>.py`, listed in `app/connectors/__init__.py` ([guide](../docs/developer/Connectors.md)) |
