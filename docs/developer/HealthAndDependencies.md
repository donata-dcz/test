# Health checks and dependency scanning

- **Scope:** application server, web client, Android client, CI
- **Features:** SYS-HEALTH, SEC-DEPS

## Health endpoint

`GET /healthz` on the server gives one state per dependency
(`server/app/routers/health.py`):

```json
{
  "status": "ok",
  "checks": { "database": "ok", "scheduler": "ok", "runner": "ok", "smtp": "disabled" }
}
```

| Check | `ok` when | `disabled` when |
|-------|-----------|-----------------|
| `database` | PostgreSQL answers `SELECT 1` | never |
| `scheduler` | The hook loop ([Hooks](Hooks.md)) is running | `SCHEDULER_ENABLED=false` |
| `runner` | The loop that executes pending runs is running | `SCHEDULER_ENABLED=false` |
| `smtp` | The SMTP server accepts a connection; no login, nothing sent | `SMTP_USER` or `SMTP_PASSWORD` is empty |

- Each check has 3 seconds to answer, then counts as `down`: the endpoint never
  hangs on a dependency.
- `disabled` means turned off by the settings. It is not a failure.
- The answer is `200` with `status: "ok"`, or `503` with `status: "down"` as
  soon as one check is `down`.
- The server image runs the same request every 30 seconds (`HEALTHCHECK` in
  `server/Dockerfile`). After three failures in a row, `docker compose ps`
  shows the server `unhealthy`.
- The web image has its own `/healthz`, answered by nginx: it tells that the
  static site is served.
- In the web client, **My workflows** shows a warning when the server answers
  `503`. The list stays usable.

Tests: `server/tests/test_health.py` covers each state, the `503`, and a
dependency that does not answer in time.

## Dependency scanning

Each part is scanned in its CI workflow, on every pull request and every push
to `dev` and `main` that touches it. A known vulnerability fails the job and
blocks the pull request.

| Part | Workflow | Tool | Source of truth | Fails on |
|------|----------|------|-----------------|----------|
| Server | `.github/workflows/server.yml` | `pip-audit -r requirements.txt` | Pinned `requirements.txt` | Any known vulnerability |
| Web client | `.github/workflows/web.yml` | `npm audit --audit-level=high` | `package-lock.json` | Severity high or critical |
| Android client | `.github/workflows/mobile.yml` | OSV-Scanner (`google/osv-scanner-action`) | `pubspec.lock` | Any known vulnerability |

Run them locally:

```sh
cd server && .venv/bin/pip-audit -r requirements.txt
cd web && npm audit --audit-level=high
osv-scanner scan source --lockfile=mobile/pubspec.lock
```

**Limit.** A scan only runs when its part changes. A vulnerability published
later, on a dependency nobody touches, is found at the next change.
