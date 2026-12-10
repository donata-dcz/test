# AREA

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

## Tech Stack

- **Backend:** FastAPI and Python.
- **Database:** PostgreSQL.
- **Frontend:** React, TypeScript, and Vite.
- **Mobile:** Flutter and Dart for the Android application.
- **Containerization:** Docker Compose.
- **Documentation:** Markdown with MkDocs Material.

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

## Architecture

These are the target product locations. The server, web, and mobile
applications will be added as their implementations are developed; current
client experiments are under `poc/mobile/`.

| Path | Role |
|------|------|
| `server/` | Application server, API, service integrations, hooks, and workflow execution |
| `web/` | Browser client and workflow builder |
| `mobile/` | Mobile client for workflow control and activity |
| `poc/` | Proof-of-concept experiments; current Angular and Flutter examples are under `poc/mobile/` |
| `docs/` | Product and developer documentation |

## Web client

The web client is in [`web/`](web/). It covers the account, the service
subscriptions and the workflow builder, in French and English, with a light
and a dark theme. Until the server publishes its API, it runs on simulated
data (MSW) that follows the contract proposed in
[`web/API_CONTRACT.md`](web/API_CONTRACT.md).

| Sign-in | Workflows |
|---------|-----------|
| ![Sign-in screen](web/docs/screenshots/login.png) | ![Workflow list with the last run of each workflow](web/docs/screenshots/workflows.png) |
| **Workflow builder** | **Services** |
| ![Builder with a trigger, two reactions and the settings of the selected step](web/docs/screenshots/builder.png) | ![Connected services with their OAuth2 state](web/docs/screenshots/services.png) |

Run it locally with simulated data (Node.js 22):

```sh
cd web
npm ci
cp .env.example .env.local   # then set VITE_ENABLE_MOCKS=true
npm run dev
```

Then open <http://localhost:5173> and sign in with `deniz.test@epitech.eu` /
`motdepasse2026`, or create an account. Scripts, configuration, Docker image
and conventions are described in [`web/README.md`](web/README.md); how to
contribute is in [`HOWTOCONTRIBUTE.md`](HOWTOCONTRIBUTE.md).

## Documentation

The [AREA documentation](https://donata-dcz.github.io/Area/) is published on
GitHub Pages.

## Contributors

- [Deniz Demir](https://github.com/DenizEpitech)
- [Donata Contant](https://github.com/donata-dcz)
- [Helena Akoffon](https://github.com/helenaturning)
- [Marc-Antoine Sadio](https://github.com/kazoookidd)
