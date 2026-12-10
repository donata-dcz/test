# Developer guide

This guide is the entry point for understanding the AREA codebase, running the available clients, and finding the architecture information relevant to implementation.

## Product architecture

| Folder | Responsibility |
|--------|----------------|
| `server/` | Application server: API, service integrations, hooks, and workflow execution |
| `web/` | Web client: account, service connections, and workflow builder |
| `mobile/` | Mobile client: workflow list, controls, and activity |
| `poc/` | Isolated experiments and prototypes |
| `docs/` | Product and developer documentation |

Implementation status varies by component. The Flutter Android project is in `mobile/`, web client foundations are in `web/`, and `server/` is still the planned location for the production API. Experiments remain isolated under `poc/`.

## Contributing

The project separates client responsibilities from server responsibilities:

- The **web client** is responsible for configuring workflows.
- The **mobile client** is responsible for viewing and controlling workflows.
- The **application server** owns validation, service integrations, hooks, workflow execution, and the API contract.

When contributing, keep this boundary in mind: client-side validation helps the user, but workflow structure and permissions must be validated by the server. Service-specific Actions and REActions should be discoverable by the clients rather than duplicated as a hard-coded catalogue.

The checked-in clients are under development and are not yet a complete, server-backed workflow system.

## Where to go next

| If you want to... | Read |
|-------------------|------|
| See the end-to-end proof-of-concept scope and current experiments | [Proof of Concept](ProofOfConcept.md) |
| Review technology options and decisions | [Project technical choices](../project/TechnicalChoices.md) |
