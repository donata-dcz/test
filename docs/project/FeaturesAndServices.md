# Features and services

AREA is designed to connect online services in automated workflows. This page describes the product features and service examples, and distinguishes the planned product from what the current prototypes can do.

## Workflow features

A workflow is made from the following building blocks:

| Building block | Role |
|----------------|------|
| **Action** | An event in a connected service that starts a workflow, such as a new issue |
| **Hook** | Detects an Action and asks the server to start the matching workflow |
| **REAction** | A task AREA performs in response, such as creating a task or sending a message |
| **Condition** | Optionally routes execution down one of two branches using data from the workflow |

The planned product lets users connect services, create and edit workflows in the web client, and enable or disable and monitor workflows in the mobile client. The application server is responsible for validating workflows, detecting events, and executing their steps. Workflow data can be passed between steps. Planned account features include local and external-provider sign-in, sign-up, and sign-out, plus authorization for connected services.
Mobile login is tracked as **SEC-AUTH on the mobile login**.

## Features

The following features are planned for the product, platform, security, and reliability.

- Keep secrets out of source code, container images, and logs (**SYS-SECRETS**);
  complete verification and evidence (**SYS-SECRETS: finalisation + evidence**).
  Evidence: [Secrets](../developer/Secrets.md).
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

| Service or example | Sample use |
|--------------------|------------|
| RSS/HTTP | Start a workflow when a feed or HTTP endpoint reports a new item |
| Google | Notify when an email is received |
| Discord | Send a notification when an important email arrives |
| GitHub | Start a workflow when an issue is assigned |
| Notion | Create a task for an assigned GitHub issue |
| Timer | Start a workflow when a deadline approaches |
