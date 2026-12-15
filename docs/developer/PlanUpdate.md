# Plan update and change analysis (MVP)

This document compares the plan with what actually happened before the MVP
milestone, explains what changes and why, and updates the plan for the final
product. It answers issue #46 (*Plan update + change analysis*).

## 1. Context

| Item | Value |
|------|-------|
| Team | 4 members |
| Milestone concerned | MVP (15/12) |
| MVP goal | A reproducibly deployable product with one workflow running end to end (a trigger, at least two reactions, one condition), served OpenAPI, first technical documentation |
| Date of this update | 14/12/2026 |

Our rule is that a change to the plan is written down with the evidence that
caused it and its cost. A milestone is a deadline, not a scope freeze.

## 2. Summary of the change

We do not have the time to finish three issues before the MVP deadline. We
move them from the **Jalon 2 - MVP** milestone to **Jalon 3** so that the MVP
protects its critical path: a coherent, deployable product with a workflow
running end to end.

| Issue | Title | Labels | Priority | Assignee | Status before | Decision |
|-------|-------|--------|----------|----------|---------------|----------|
| #21 | Safe templating (no code evaluation) | `backend`, `security` | Medium | kazoookidd | To Do | Moved to Jalon 3 |
| #24 | Execution log + history endpoint | `backend` | Low | helenaturning | To Do | Moved to Jalon 3 |
| #35 | Mobile: setup, server address, login | `mobile` | High | donata-dcz | In progress | Moved to Jalon 3 |

## 3. What is deferred

### #21 Safe templating (no code evaluation)

- **Need:** reactions use variables from the trigger without ever evaluating
  user input as code.
- **Acceptance criteria:** only variable substitution is supported; an unknown
  variable gives a clear error; tests include injection attempts (expressions,
  nested braces, huge input).
- **Deferred:** the hardened substitution engine and its injection test suite.

### #24 Execution log + history endpoint

- **Need:** record every execution (when, which workflow, result, error) and
  expose it.
- **Acceptance criteria:** entries persisted with status and error message; a
  paginated history endpoint described in the OpenAPI; consumed by web and
  mobile.
- **Deferred:** persistence of executions and the history endpoint.

### #35 Mobile: setup, server address, login

- **Need:** onboarding of the Android app.
- **Acceptance criteria:** server address configurable and validated; login
  works against the real server; session survives app restart.
- **Current state:** the mobile code already has a configurable server address,
  validation and session persistence, but the app still runs on hard-coded demo
  data (`DemoBackend`). Login against the real server is not done. *(To be
  confirmed by the assignee.)*

## 4. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Late security work forces changes in reactions already written | Restrict MVP reactions to the variables declared by each node, and keep substitution in a single module |
| Mobile falls behind and becomes the less complete client | Make #35 the first task of Jalon 3 and freeze the OpenAPI contract the mobile uses early |
| A late execution log forces changes in the workflow engine | Add an end-of-execution extension point in the engine at the MVP, without persistence |
| The final demonstration depends on too many deferred items | Schedule these three issues first in Jalon 3 and verify them before the other features |

## 5. Updated plan

Order for Jalon 3, following the dependencies:

1. **#35** Mobile: setup, server address, real login (unblocks the rest of the
   mobile work).
2. **#24** Execution log and paginated history endpoint, added to the OpenAPI.
3. **#37** Mobile: execution history, consuming #24.
4. **#21** Safe templating, with injection tests.
5. **#52** OpenAPI contract tests extended to the new endpoints.

Board updates to make on GitHub Projects:

- change the milestone of #21, #24 and #35 to Jalon 3;
- set target dates and assignees for Jalon 3;
- update the blocked-by relations between #24, #35 and #37;
- keep the label `plan` on this change and link it to #46.
