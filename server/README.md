# AREA server

Application server of AREA: FastAPI (Python 3.12) and PostgreSQL. See
[`docs/project/technical-choices/Server.md`](../docs/project/technical-choices/Server.md)
for the reasons behind the stack.

## Run it

With Docker, from the repository root (server and database):

```sh
cp .env.example .env   # then set POSTGRES_PASSWORD
docker compose up --build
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
| <http://localhost:8080/healthz> | State of each dependency, `503` if one is down |

## Tests

```sh
.venv/bin/pytest
.venv/bin/pip-audit -r requirements.txt
```

The tests use an in-memory SQLite database, so they do not need PostgreSQL.

## Where things go

| Need | Place |
|------|-------|
| A new group of routes | `app/routers/<domain>.py`, included in `app/main.py` |
| A setting | `app/config.py`, read from the environment; documented in `.env.example` |
| A database model | a class inheriting `app.db.Base` |
| A database session in a route | `session: AsyncSession = Depends(get_session)` |
| A new service of the catalogue | `SERVICES` in `app/routers/about.py` |
