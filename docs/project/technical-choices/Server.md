# Application server: FastAPI and Python

## Decision

Use **FastAPI with Python** for the AREA application server. The server is the
system of record for users, service connections, workflow definitions, and
execution. It exposes the API used by both clients and owns all business
rules.

The choice rests on two things: the team already works in Python, and FastAPI
generates an OpenAPI description from typed routes and schemas, which is the
contract between the server and the two clients. It does not imply that
authentication, workflow execution, or service integrations already exist.

## Why FastAPI and Python

| What AREA needs | How FastAPI + Python answers it | Basis |
|---|---|---|
| The server serves an OpenAPI description and a browsable interface, covering every endpoint and error response; a test fails if code and description diverge | Routes and typed models produce the OpenAPI document from the real code; the document and an interactive page are served by the framework. A contract test can compare actual responses to that document | Framework capability; to be proven by the contract test |
| Workflow structure and key-path references are checked when a workflow is saved | Typed request models validate every definition at the API boundary; the structural rules (one condition, no nesting, declared keys only) are added as explicit validators | Design reasoning |
| Hooks must detect events with no client open, and many third-party services are polled | Python's asynchronous I/O suits waiting on external APIs; hooks run in a scheduler separate from request handling (the scheduler itself is chosen in the engine design) | Design reasoning |
| Connectors for GitHub, Gmail, Discord, Notion and OAuth2 | Client libraries and OAuth2 helpers exist in Python for these services; to confirm per connector | Ecosystem knowledge, to confirm |
| Server and clients are built in parallel by different members | A typed schema is the shared contract; a lightweight API framework keeps the glue code small | Design reasoning |
| Full-stack frameworks are discouraged by the subject | FastAPI is API-only and imposes no page templating or client coupling | Subject |
| Delivery speed | The team already knows Python | Team experience (declared) |

## Why not the others

| Option | What it offers | Why we did not choose it for AREA | What would make us reconsider |
|---|---|---|---|
| Django REST Framework + Python | Mature integrated framework: ORM, authentication, admin, large API ecosystem | More framework structure than an API-first service needs, since AREA's value is the workflow engine rather than CRUD screens. An accurate OpenAPI usually needs an extra schema package instead of coming from typed routes | Selecting an administration feature where the built-in admin would save real time |
| NestJS + TypeScript | Structured modules and dependency injection; same language as the web client | Less team experience on the server side. Sharing a language with the web client brings little here, because the clients consume the server through OpenAPI, not through shared code. OpenAPI and runtime validation still need deliberate configuration | The team gains Node experience and wants to share validation types with the web client |
| Axum + Rust | Strong performance and compile-time guarantees (experiment kept in `poc/backend/`) | Steeper learning curve and slower iteration on glue code, for a workload that mostly waits on third-party APIs, where raw speed is not the constraint. OpenAPI generation needs extra libraries | The hook engine becomes CPU-bound and measurements show Python cannot keep up |

FastAPI was selected for the generated contract and team familiarity, not
because it removes the need to design the workflow engine or secure the API.

## Accepted trade-offs

| Cost we accept | How we handle it |
|---|---|
| FastAPI does not decide persistence, migrations, background execution, authentication or hardening for us | Each is an explicit decision: persistence in `Database.md`, the rest in the engine and security design |
| Python is slower than compiled languages | Acceptable while the load is dominated by waiting on external services; revisit if profiling shows otherwise |
| Familiarity may bias the choice | The OpenAPI contract tests and the business logic kept behind abstractions limit the cost of changing course |
| Dynamic typing can hide errors | Type hints and a static type check in CI (planned) |

## Responsibilities

The application server is responsible for:

- account authentication and authorization;
- storing and protecting service credentials and user connections;
- publishing the service, Action, and REAction discovery catalogue;
- validating workflow definitions and ownership;
- detecting or receiving Action events through hooks;
- executing REActions and optional conditions;
- exposing execution status and errors to the web and mobile clients;
- defining and maintaining the OpenAPI contract used by both clients.

Clients may provide convenient validation and interaction, but the server
must revalidate every operation and enforce ownership and permissions.

## API contract

OpenAPI is the intended boundary between server and clients. The server should
own the contract and publish it from the real API implementation. Client
types, request schemas, and service discovery should be generated or verified
against that contract rather than independently guessed.

The current mobile login flow requires an agreed endpoint and response schema.
The mobile app currently expects `POST /auth/login` with JSON `email` and
`password`, returning `access_token` and `token_type: "bearer"`. This is a
client integration expectation only: the production server must confirm or
replace it in the shared OpenAPI contract. The subject describes local
authentication with a username and password, so the contract must state
whether the identifier is an email or a username.

## Security requirements

OpenAPI documentation and Pydantic validation are not authorization. The
server must explicitly implement and test:

- authentication, authorization, and per-user resource ownership;
- password hashing and rate limits for local authentication;
- allow-listed redirects, OAuth state, and PKCE for external identity flows;
- strict input validation, including workflow references and connector
  parameters;
- secret handling that excludes tokens and passwords from logs and images;
- appropriate CORS, TLS termination, and trusted-proxy configuration;
- safe, bounded error responses that do not disclose secrets or internals.

Database access, background workers, and service integrations also require
separate credentials and least-privilege configuration.

## Reliability and testing

Workflow execution should not depend on a client remaining open. The server
must handle asynchronous work, retries, and duplicate events deliberately.
Retries need idempotency so a repeated attempt does not create duplicate
external side effects. Failed work should be observable and recoverable.

Tests should cover successful and failing authentication, authorization
boundaries, malformed workflow definitions, service failures, retries, and
execution results. API contract tests should ensure that OpenAPI reflects
the actual routes and schemas.
