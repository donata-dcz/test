# Project organization

This document describes how our team plans, tracks and ships AREA.

## 1. Context and constraints

| Item | Value |
|------|-------|
| Team | 4 members (see Contributors in the README) |
| Milestones | Plan (30/11 to 02/12), MVP (14/12 to 16/12), Final product (18/01 to 20/01), following the school calendar |
| Components | Server, web client, mobile client, built in parallel |
| Branches | GitHub repository, branches `main`, `dev` and `feat/*` |
| Catalogue targets | `S ≥ 5` services (at least half OAuth2), `A + R ≥ 10`, `D ≥ 8` |

## 2. Method benchmark

| Method | Strengths for this project | Weaknesses for this project |
|--------|---------------------------|-----------------------------|
| Scrum | Fixed rhythm, clear review | Roles and ceremonies are heavy for 4 people; sprints do not match 3 irregular milestones |
| Kanban | Light, visual, WIP limits, easy to start | No built-in rhythm; needs explicit milestone dates |
| Scrumban | Kanban board plus a weekly planning and review | Slightly more discipline than pure Kanban |
| Waterfall | Simple to explain | Contradicts the subject: decisions must change when evidence changes |

**Scrumban** A Kanban board with WIP limits, a 30-minute weekly
planning aligned on the next milestone, and a short review after each
milestone. The weekly review is where plan changes and their cost are written
down, as the MVP milestone requires.

## 3. Tool benchmark: GitHub Projects

### Decision

Use **GitHub Projects** for the board and the roadmap, **GitHub Issues** for
tasks, **GitHub Pull Requests** for review and **GitHub Actions** for CI. The
tracker stays in the same place as the code, so a task, its pull request and
its CI result are one click apart.

This choice rests on repository integration and on the team already working in
GitHub. Linear and Jira are credible alternatives; the comparison below is a
reading of the vendors' documentation, not evidence that GitHub Projects is
universally better.

### Requirements

The tool must:

- break the project into tasks that are **actionable, scheduled, assigned and
  have their dependencies identified**, as the Plan milestone requires;
- show the three milestones (Plan 30/11 to 02/12, MVP 14/12 to 16/12, Final 18/01 to 20/01) on a timeline;
- link every task to the pull request that delivers it and to the CI result;
- be usable by the four members at no cost, with no extra account to manage;
- make plan changes visible, with their reason and cost (MVP milestone);
- leave a history that supports each member's individual architecture defense.

### Comparison

Each cell summarizes what the vendor documents for a **free or included**
plan. "Not checked" means the point was not verified in this benchmark and must
not be assumed. Sources and the check date are listed at the end of the
section.

| Criterion | GitHub Projects | Linear | Jira | Trello | Notion |
|-----------|-----------------|--------|------|--------|--------|
| Link between a task and its pull request | Native: issues and pull requests live in the repository, and assignees, milestones and labels stay in sync with the project | Through the GitHub integration, available on the free plan | Through an app or integration | Through the GitHub Power-Up | Through the GitHub integration, which fills a database with repository data |
| Views for daily work and milestones | Table, board and roadmap layouts over the same items, plus iteration fields and charts | Issues, projects and cycles are included in the free plan | Boards, backlog, list, timeline and calendar views in every plan | Free plan: Kanban board only; timeline, table and calendar are paid views | Table, board, timeline, calendar and list views on one database |
| Task hierarchy and dependencies | Sub-issues, and "blocked by" and "blocking" relations between issues | Not checked | Not checked | No native dependencies reported; a Gantt view needs a Power-Up | Sub-tasks and dependency links |
| Automation | Built-in workflows (for example set Done when an issue closes, auto-add, auto-archive), plus GitHub Actions and the GraphQL API | API and webhook access on every plan | Free plan has limited automation | Free plan has a monthly cap on automation runs | Database automations, buttons and webhook actions |
| Cost for 4 students | Part of the repository's GitHub plan; to verify for our organization | Free plan: unlimited members, 2 teams, 250 issues, 10 MB uploads | Free plan: up to 10 users, 2 GB, no time limit; limited permissions and no audit log | Free plan: up to 10 boards and 10 collaborators per workspace | Free plan has limits on guests and version history; the free student Plus plan is limited to one member |
| Extra account to manage | None, everyone already has GitHub | Yes | Yes (Atlassian) | Yes (Atlassian) | Yes |

### Why GitHub Projects

| What AREA needs | How the choice answers it | Basis |
|---|---|---|
| Tasks linked to code and CI | Issues, pull requests and Actions live in the same repository; a pull request can close its issue | GitHub documentation |
| A dated plan with 3 milestones | Table, board and roadmap views over the same items, with date, iteration and milestone fields | GitHub documentation |
| Assigned tasks with estimates | Assignee, milestone and labels come from the issue; number and single-select fields add an estimate and a workstream | GitHub documentation |
| Dependencies identified | Sub-issues to break work down, and blocked-by relations between issues | GitHub documentation |
| Little manual board upkeep | Built-in workflows update the status automatically, for example when an issue is closed | GitHub documentation |
| No cost and no extra account | Projects is part of GitHub; the plan limits for our organization remain to be checked | To verify |
| Fast onboarding | The team already uses GitHub for the repository and CI | Team practice (declared) |
| Evidence for the individual defense | Issue and pull request history sits next to the commits | Tool capability |

### Why not the others

| Option | What it offers | Why we did not choose it for AREA | What would make us reconsider |
|---|---|---|---|
| Linear | Fast issue tracker with projects and cycles, a GitHub integration, and a free plan | A separate tool with its own account, linked to pull requests through an integration. The free plan caps the workspace at 250 issues and 2 teams, which is enough only if the backlog stays small. Dependencies were not checked | GitHub Projects automation proves too limited for the weekly review |
| Jira | Boards, backlog, timeline and calendar on every plan, and a large app marketplace | The free plan covers up to 10 users but has limited permissions, no audit log and limited automation. It adds an Atlassian account and a configuration effort that a 4-person team does not need | A need for formal reporting that GitHub cannot give |
| Trello | Simple Kanban board, with a GitHub Power-Up | On the free plan only the Kanban view is available, and the timeline, table and calendar views are paid. That leaves no free timeline for the three milestones. It would also duplicate what GitHub already tracks | The team wants a board only, and no timeline |
| Notion | Flexible databases with table, board and timeline views, and a GitHub integration | Documentation is already in `docs/` with MkDocs. The free tier limits guests and version history, and the free student plan is single-member. Pull requests and CI stay one integration away | The team decides to write notes outside the repository |
| GitLab boards | Integrated issues and boards | Excluded: the repository is on GitHub, so it would require moving everything | The repository moves to GitLab |

## 4. Supporting tools

| Need | Tool |
|------|------|
| Task board and roadmap | GitHub Projects |
| Code review and CI | GitHub Pull Requests and Actions |
| Team chat and meetings | Team to confirm (Discord) |
| Design | Figma, mobile and web files |
| Documentation | Markdown in `docs/`, published with MkDocs Material |
| Decisions | ADRs in `docs/adr/` (also the **ENG-ADR** feature) |

## 5. Git workflow

- `main`: always deployable; releases are built from it. It only receives
  pull requests from `dev`, enforced by CI.
- `dev`: integration branch; feature branches are merged into it.
- `feat/<scope>-<topic>`, `fix/<scope>-<topic>`: one branch per task, for
  example `feat/mobile-init`.
- Every change goes through a pull request with at least one reviewer who did
  not write it. CI must be green (format, analysis, tests, build, dependency
  scan) before merging.
- Commit messages follow Conventional Commits: `feat: …`,
  `fix: …`, `docs: …`, `style: …`, `ci: …`.
- GitHub Actions runs the linter, the tests and the build on every
  contribution, and builds the documentation site with MkDocs.
- A change to the plan is written down with the evidence that caused it and
  its cost. A milestone is a deadline, not a scope freeze.

## 6. Board and task rules

Columns: **Backlog -> In progress -> In review -> Done**.

**Labels:** `server`, `web`, `mobile`, `docs`, `ci`, `security`, `database`, `backend`, `frontend`, `plan`, `accessibility`, `auth`, `connector`, `devops`, `poc` and one label per catalogue feature.

**Definition of done**

1. Code merged on `dev` through a reviewed pull request, CI green.
2. Tests cover the success and the failure path.
3. OpenAPI description updated if an endpoint changed.
4. Documentation updated (`README.md`, `HOWTOCONTRIBUTE.md` or `docs/`).

## 7. Catalogue features and ownership

Difficulty uses the subject's scale (1 small, 2 medium, 3 large). The team
must reach `D ≥ 2 × 4 = 8`.

| Feature | Topic | Difficulty | Milestone |
|---------|-------|:----------:|-----------|
| SYS-SECRETS | Secrets management | 1 | MVP |
| SEC-AUTH | Authentication hardening | 2 | MVP |
| SEC-DEPS | Dependency scanning | 1 | MVP |
| SYS-HEALTH | Health checks | 1 | MVP |
| ENG-RETRY | Retries and idempotency | 2 | Final |
| SYS-RELEASE | Release automation | 2 | Final |
| ENG-ADR | Architecture decision records | 1 | Plan |
| **Total** | | **10** | |

10 is above the minimum of 8, which leaves room if one feature has to be
dropped. The subject asks to spread the work fairly, so every task has an
assignee on the board and the points are re-balanced at each milestone.

## 8. Workstreams

| Workstream | Scope | Interface with others |
|------------|-------|-----------------------|
| Server | API, hooks, workflow engine, connectors, persistence | Publishes the OpenAPI description and the service catalogue |
| Auth | Authentication, authorization, user management | Integrates with all workstreams; provides a library for the server and clients |
| Web client | Account, subscriptions, workflow builder | Consumes the API |
| Mobile client | Monitoring, enable and disable, history | Consumes the API; no workflow editing |

Each member owns one primary workstream and reviews another. The one
significant architectural question each member must identify at Plan is
recorded in the Plan deliverable.
