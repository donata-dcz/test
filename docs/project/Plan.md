# Plan: web client, features and organisation

This page covers the web client's share of the Milestone 1 plan. Items marked
**to confirm** are proposals the whole group must validate; the other members'
parts are left to them.

Dates follow the school calendar: Plan 30/11 to 02/12, MVP 14/12 to 16/12,
Final Product 18/01 to 20/01. M = 4 members.

## Requirements to reach

| Quantity | Needed (M = 4) | Planned |
|----------|----------------|---------|
| Difficulty points D | at least 8 | 10 (see below) |
| Services S | at least 5, half through OAuth2 | 6, of which 4 through OAuth2 (Google, Discord, GitHub, Notion) |
| Actions + REActions A+R | at least 10 | **not yet listed**, to be written by the group |

The calculation uses the less complete client, so the web and mobile clients must
offer the same Services, Actions and REActions.

## Features and the web share

Difficulty comes from the catalogue (1 = small, 2 = medium, 3 = large).

| Feature | Difficulty | What the web client has to do | Web owner |
|---------|:----------:|-------------------------------|-----------|
| SEC-AUTH | 2 | Login and OAuth callback screens, show the rate-limit status and retry signal, no secret in the URL or logs. Web and mobile login are both demonstrated | Deniz |
| SEC-DEPS | 1 | Dependency scanning in CI for the web project | Deniz |
| SYS-RELEASE | 2 | Web image built per commit and included in the release | Deniz (web image only) |
| SYS-SECRETS | 1 | No secret in the web source, image or logs | Deniz (web only) |
| ENG-ADR | 1 | One record for the web stack choice and one for the builder form | Deniz (web records) |
| ENG-RETRY | 2 | None required in the web client | none |
| SYS-HEALTH | 1 | None required in the web client | none |
| **Total** | **10** | | |

Ownership of the server and mobile parts of each feature is **to confirm** by the
group. Their learning rationale is not written here: it belongs to the member who
takes them. No selected feature is in the AI domain; the group has to justify that
choice.

## Web tasks

Server dependencies are marked "Server". The server owner is **to confirm**.
Each task is done only when its check can be shown.

| Id | Task | Owner | Due | Depends on | Done when |
|----|------|-------|-----|------------|-----------|
| W1 | Web project (Vite, React, TypeScript), lint and test scripts | Deniz | 04/12 | none | `npm run lint`, `npm test` and `npm run build` pass |
| W2 | Web job in CI: lint, tests, build, dependency scan | Deniz | 05/12 | W1 | A failing check is visible on a pull request |
| W3 | Docker image (static build served by nginx) and its place in Compose | Deniz | 08/12 | W1; Server: Compose file | `docker compose up` serves the web client |
| W4 | OpenAPI draft v0 reviewed by the web side, typed client generated, mock server | Deniz | 06/12 | Server: OpenAPI v0 | Client compiles against the mock |
| W5 | Layout, English/French, accessibility base (labels, keyboard, focus) | Deniz | 08/12 | W1 | `axe-core` test passes, language switch works |
| W6 | Local account screens: register with confirmation, login, logout | Deniz | 10/12 | W4; Server: auth endpoints | A user registers, confirms and logs in |
| W7 | Services screen: catalogue from the discovery endpoint, subscribe, OAuth2 consent and callback | Deniz | 12/12 | W6; Server: discovery and OAuth endpoints | A user connects at least one OAuth2 service |
| W8 | Workflow builder v0: one trigger, two REActions, one condition, forms built from the catalogue, validation errors shown | Deniz | 13/12 | W7; Server: workflow save with validation | A workflow with trigger, two reactions and a condition is saved |
| W9 | Workflow list, enable/disable, last executions | Deniz | 14/12 | W8; Server: workflows and executions endpoints | The MVP workflow runs from a hook with no client open, and its result shows |
| W10 | Web section of the README and HOWTOCONTRIBUTE | Deniz | 14/12 | W3 | Someone else follows it and runs the client |
| W11 | Sign-in with an external identity provider (OIDC) | to confirm | 16/12 | W6; Server: OIDC endpoints | Login with the external provider works |
| W12 | Builder up to four or more reactions, references to earlier results | Deniz | 08/01 | W8 | A workflow with four reactions runs live |
| W13 | Web accessibility audit report (method, tool, screens, fixes, what is left) | Deniz | 14/01 | W5 to W9 | Report committed, claims reproducible |
| W14 | Web unit and functional tests on success and failure paths | Deniz | 16/01 | W6 to W9 | Tests pass in CI |

## Project management method and tools

**To confirm** by the group. Proposal, based on what the repository already uses:

| Topic | Proposal |
|-------|----------|
| Method | Kanban with a weekly planning point and a short check-in between milestones. A milestone is a deadline, not a scope freeze |
| Task board | GitHub Projects, one card per task from the tables above, each with an owner and a due date |
| Branches | `main` only receives pull requests from `dev` (enforced by CI); feature branches go to `dev` |
| Commits | Prefixes already in the history: `feat:`, `fix:`, `docs:`, `rm:`, `merge:` |
| Review | Every pull request is reviewed by one other member before merging |
| CI | GitHub Actions: lint, tests and build on every contribution; documentation site built with MkDocs |
| Documentation | MkDocs in `docs/`, one architecture decision record per significant choice |
| Plan changes | A change to the plan is written down with the evidence that caused it and its cost |
