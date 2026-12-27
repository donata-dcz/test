# AREA

[![State of main](https://github.com/EpitechPGE3-2026/G-YEP-500-PAR-5-1-area-17/actions/workflows/images.yml/badge.svg?branch=main)](https://github.com/EpitechPGE3-2026/G-YEP-500-PAR-5-1-area-17/actions/workflows/images.yml?query=branch%3Amain)

AREA connects online services so people can automate tasks across them. Users
choose the services they use and build workflows that respond to events,
perform actions, and optionally branch according to a condition.

## Overview

A workflow starts when a **hook** detects an event, called an **Action**, in a
connected service. The server then runs one or more **REActions**. An optional
condition can direct the workflow into one of two branches.

For example, an issue assignment could trigger AREA to create a task in
another service and send a notification. Data from one step can be used by
later steps. Workflows run on the server, independently of whether a client
is open.

AREA is designed as a suite of three components:

| Component | Responsibility |
|-----------|----------------|
| Application server | Manages accounts, service connections, workflow validation and execution; exposes the API and service catalogue |
| Web client | Manages accounts and service subscriptions, and provides the workflow builder |
| Mobile client | Lists and monitors workflows, and lets users enable or disable them |

Workflow creation is web-only. The mobile app focuses on monitoring and
control. The target product supports local authentication, external identity
providers, and delegated authorization for connected services.

## Features

The following features are planned for the product, platform, security, and reliability.

- Keep secrets out of source code, container images, and logs (**SYS-SECRETS**);
  complete verification and evidence (**SYS-SECRETS: finalisation + evidence**).
- Secure web and server authentication with redirect allow-lists, OAuth state, PKCE, and rate limiting (**SEC-AUTH: redirect allow list, state, PKCE, rate limiting (web/server)**);
  capture evidence and rehearse the flow (**SEC-AUTH: evidence entries + live rehearsal**).
- Scan dependencies in CI for the server and both clients (**SEC-DEPS: dependency scanning in CI (server + both clients)**), and provide a health endpoint for each dependency (**SYS-HEALTH: per-dependency health endpoint**).
  Finalize and collect evidence for both (**SYS-HEALTH + SEC-DEPS: finalisation + evidence**).
- Retry workflow steps safely with idempotency (**ENG-RETRY: retry policy + idempotency (v1)**);
  support a dead-letter store and replay (**ENG-RETRY (2/2): dead-letter store, replay + proof**).
- Cover successful and failing cases with unit and functional tests (**Unit + functional tests (success and failure)**).
- Build images per commit and use tag-driven releases (**SYS-RELEASE (1/2): images per commit + tag-driven release**);
  support deployment, automatic rollback, and redeployment (**SYS-RELEASE (2/2): deploy, auto-rollback, redeploy, badge**).
- Document at least three architecture decision records, including one for the workflow engine (**ENG-ADR: docs/adr + >= 3 ADRs (one on the workflow engine)**).

## Services

The following services are planned for the product, with Actions and REActions to be implemented in the server:

- RSS/HTTP: Start a workflow when a feed or HTTP endpoint reports a new item.
- Google: Notify when an email is received.
- Discord: Send a notification when an important email arrives.
- GitHub: Start a workflow when an issue is assigned.
- Notion: Create a task for an assigned GitHub issue.
- Timer: Start a workflow when a deadline approaches.

## Tech Stack

- **Backend:** FastAPI and Python.
- **Database:** PostgreSQL.
- **Frontend:** React, TypeScript, and Vite.
- **Mobile:** Flutter and Dart for the Android application.
- **Containerization:** Docker Compose.
- **Documentation:** Markdown with MkDocs Material.

## Usage

### Prerequisites

- Docker Compose
- Python and FastAPI, PostgreSQL (server)
- Node.js 22, React 18, TypeScript and Vite (web client)
- Flutter 3.47.4 and Dart 3.13, with an Android emulator or device (mobile client)

### Installation

```bash
git clone git@github.com:EpitechPGE3-2026/G-YEP-500-PAR-5-1-area-17.git
cd G-YEP-500-PAR-5-1-area-17
docker compose up --build
```

This needs no configuration. The first build takes several minutes and
downloads several gigabytes, mostly the Android tools; the next ones reuse
the Docker cache.

| What | Where |
|------|-------|
| Web client | <http://localhost:8081> |
| Server | <http://localhost:8080> (API documentation on `/docs`) |
| Android APK | <http://localhost:8081/download/area.apk>, or `docker compose cp client_mobile:/apk/area.apk .` |

`client_mobile` builds the APK, copies it into the `apk` volume and stops: its
`exited with code 0` is expected.

**Emails.** The confirmation email is sent through Gmail when `SMTP_USER` and
`SMTP_PASSWORD` (a Google app password) are set in `.env`. Without them, open
the confirmation link printed by `docker compose logs server`.

**Settings.** Every variable is optional and described in `.env.example`. To
change one, `cp .env.example .env`, edit it and run the command again. Set at
least `SECRET_KEY` and `POSTGRES_PASSWORD` outside of local use.

**Install the APK.** On an emulator, the app already points to the server of
the computer (`http://10.0.2.2:8080`). On a phone on the same network, download
`http://<computer address>:8081/download/area.apk`, then set the server address
to `http://<computer address>:8080` in the app. If Android refuses the update
because the signature changed, uninstall the previous version first.

### Server

The server is in `server/` (FastAPI, Python 3.12, PostgreSQL). It manages
accounts, service connections, workflow validation and execution, and serves
the API and the service catalogue.

```sh
cd server
python3.12 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env
.venv/bin/alembic upgrade head          # create the tables (to verify)
.venv/bin/uvicorn app.main:app --reload --port 8080
```

The database service of `compose.yaml` does not publish a port. To use it
from the host, add `ports: ["5432:5432"]` to `db`, or point `DATABASE_URL` at
your own PostgreSQL.

**Configuration.** Every variable is optional for local use and described in
`.env.example`.

| Variable | Role |
|----------|------|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Database name, user and password. The password is only read when the database is created |
| `DATABASE_URL` | Connection URL used by the server (built from the three variables above in Docker) |
| `SECRET_KEY` | Signs the sessions, 32 characters or more: generate it with `openssl rand -hex 32`. Not set: a random key at each start, so a restart signs everyone out. A shorter or published key stops the server |
| `WEB_URL` | Public address of the web client, used in the links sent to users |
| `CORS_ORIGINS` | Web origins allowed to call the API (JSON list) |
| `SMTP_USER`, `SMTP_PASSWORD` | Gmail account and Google app password used to send the confirmation email. Without them, the link is printed in the server logs |

Letters and digits only in the database values: they are placed in a URL.

**Database migrations.** The schema is managed with Alembic (`alembic.ini`,
`server/migrations/`). Apply the migrations with `alembic upgrade head`. To
reset the local database, run `docker compose down -v`: this deletes the data.

**Tests.**

```sh
cd server
.venv/bin/pytest                        # to verify
```

**Check that it runs.** Open <http://localhost:8080/docs>. To read the
confirmation link when no SMTP account is set, run
`docker compose logs server`.

### Web client

The web client is in `web/`. It covers the account, the service
subscriptions and the workflow builder, in French and English, with a light
and a dark theme. In hybrid development mode, FastAPI supplies the Timer and
RSS catalogue and database health. MSW simulates private routes and the other
connectors. See `web/API_CONTRACT.md`.

| Sign-in | Workflows |
|---------|-----------|
| Sign-in screen | Workflow list with the last run of each workflow |
| Workflow builder | Services |
| Builder with a trigger, two reactions and the settings of the selected step | Connected services with their OAuth2 state |

Run it locally with simulated data (Node.js 22):

```sh
cd web
npm ci
cp .env.example .env.local # then set VITE_ENABLE_MOCKS=true
npm run dev
```

Then open <http://localhost:5173> and sign in with `deniz.test@epitech.eu` /
`motdepasse2026`, or create an account. Scripts, configuration, Docker image
and conventions are described in `web/README.md`; how to
contribute is in `HOWTOCONTRIBUTE.md`.

### Mobile client

The mobile client is in `mobile/`. It is a Flutter application (Flutter
3.47.4, Dart 3.13) that targets Android; iOS is only compiled for the
simulator in CI. It does **not** build workflows: it lists them, enables or
disables them, and shows what they did. It is available in French and
English, with a light, a dark and a system theme.

| Screen | Purpose |
|--------|---------|
| Server address | Set the network address of the application server |
| Sign-in, account creation, email confirmation | Authenticate and create an account |
| Workflows | List workflows with their last run, enable or disable each one |
| Workflow detail | Read-only view of the trigger and reactions, with the latest runs |
| History and run detail | Every run with its status, duration and error, if any |
| Services | Connected services and their state |
| Settings | Profile, language, theme, server address, sign-out |

The server address is stored on the phone and can be changed from the
sign-in screen. Sign-in, account creation and sign-out call the server
(`/auth/login`, `/auth/register`, `/auth/logout`). Until the server publishes
the rest of its API, the workflow, history and service screens show
simulated data. A built-in demo account works without any server:
`demo@area.test` / `Password123!`.

Run it locally:

```sh
cd mobile
flutter pub get
flutter run
```

`docker compose up --build` also builds the APK, without Flutter on the
computer (see [Installation](#installation)). It is a debug build, so that it
can call the local server over `http://`. To build it with Flutter:

```sh
flutter build apk --release --dart-define=AREA_SERVER=true
```

Without `AREA_SERVER=true`, the app shows simulated data and calls no server.

On every push to `main` that changes `mobile/`, the release workflow
(`.github/workflows/release.yml`) runs the checks, builds the APK and
publishes it as a pre-release named `mobile-v0.1.<run number>`. The APK is
signed with the debug key: it is for testing, not for the Play Store. Android
blocks plain `http://` traffic in release builds, so use an `https://` server
address, or allow cleartext traffic in the manifest for a local demo.

## Architecture

These are the target product locations. The server will be added as its
implementation is developed; the web and mobile clients are in `web/` and
`mobile/`, and earlier client experiments are under `poc/mobile/`.

| Path | Role |
|------|------|
| `server/` | Application server, API, service integrations, hooks, and workflow execution |
| `web/` | Browser client and workflow builder |
| `mobile/` | Mobile client for workflow control and activity |
| `poc/` | Proof-of-concept experiments; current Angular and Flutter examples are under `poc/mobile/` |
| `docs/` | Product and developer documentation |

## Documentation

The [AREA documentation](https://donata-dcz.github.io/Area/) is published on
GitHub Pages.

## Contributors

- [Deniz Demir](https://github.com/DenizEpitech)
- [Donata Contant](https://github.com/donata-dcz)
- [Helena Akoffon](https://github.com/helenaturning)
- [Marc-Antoine Sadio](https://github.com/kazoookidd)
