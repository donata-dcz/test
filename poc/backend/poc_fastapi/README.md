# POC: Python + FastAPI

- **Date**: 2026-11-29
- **Timebox**: 2 h (respected)
- **Stack**: Python 3.12, FastAPI 0.165, Uvicorn 0.55, APScheduler 3.11, pytest 9

## Goal

Check that FastAPI meets the backend criteria: OpenAPI generation, testability,
security tooling, and scheduler / background job support.

## What was built

| Item | Where |
|---|---|
| Server on port `8080`, overridable with the `PORT` env var | `app/main.py` (`run()`) |
| `GET /ping` returns exactly `{"status":"ok"}` | `app/main.py` |
| Scheduled job (heartbeat every 5 s) | `app/main.py` (`AsyncIOScheduler`) |
| Tests (exact body + route present in OpenAPI) | `tests/test_ping.py` |
| OpenAPI exported to a file | `export_openapi.py` → `openapi.json` |

## Run

```bash
cd poc/backend/poc_fastapi
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt

.venv/bin/python -m app.main            # listens on 8080
PORT=3000 .venv/bin/python -m app.main  # listens on 3000

curl localhost:8080/ping                # {"status":"ok"}
```

## OpenAPI

Generated **from code** (type hints + Pydantic models), no extra annotations needed.

- JSON: `http://localhost:8080/openapi.json` (OpenAPI 3.1)
- Swagger UI: `http://localhost:8080/docs`, ReDoc: `http://localhost:8080/redoc`
- File: `.venv/bin/python export_openapi.py` → `openapi.json`

## Tests

```bash
.venv/bin/pytest -q   # 2 passed
```

`TestClient` runs the app in-process, so no server or port is needed.

## Security tooling

- `pip-audit -r requirements.txt`: on the first try it flagged **5 CVEs** in an
  old Starlette pin. Upgrading fixed them, and it now reports *No known vulnerabilities*.
  The tool works and is useful.
- Also available: `bandit` (SAST), `safety`, Dependabot, Semgrep rules.

## Scheduler / background jobs

- In-process: APScheduler (interval/cron, async). Works in this POC.
- Distributed: Celery / RQ / Arq + Redis for real AREA workers.
- Built in: `BackgroundTasks` for fire-and-forget after a response.

## Measurements

| Metric | Value |
|---|---|
| Idle RSS | ~46 MB |
| Dependencies on disk (`.venv`) | ~65 MB |
| Lines of app code | ~40 |

## Findings

- + Fastest route to a documented API. The OpenAPI output matches the code exactly.
- + Pydantic validation is free and readable.
- + Python has the richest ecosystem of third-party API SDKs (Google, GitHub, Spotify…).
- - Dynamic typing: mypy/pyright needs to be enforced in CI.
- - The GIL limits CPU-bound work, which matters little for an I/O-bound AREA engine.
