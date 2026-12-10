# AREA

AREA connects online services so users can automate useful tasks across them. A workflow reacts to an event in one service, performs actions in others, and can use a condition to choose between two paths.

## Product model

| Element | Responsibility |
|---------|----------------|
| Service | An external platform AREA can connect to |
| Action | An event in a service that starts a workflow |
| Hook | Detects an Action and triggers its workflow |
| REAction | A task performed by the workflow |
| Condition | Optionally routes execution into one of two branches |

Workflows are created in the web client and executed by the application server. The mobile client is designed for listing, enabling or disabling, and monitoring workflows. The server exposes an API and a discoverable catalogue of available Services, Actions and REActions.

## Architecture

- **Application server:** owns business logic, accounts, service connections,
  workflow validation and execution. Hooks detect events without requiring a
  client to be open.
- **Web client:** manages accounts and service subscriptions, and provides
  the workflow builder.
- **Mobile client:** lets users control and monitor workflows.

The target product includes local authentication and sign-in through an external identity provider. Connected services use delegated authorization when AREA needs to act on a user's behalf.

## Contributors

- [Deniz Demir](https://github.com/DenizEpitech)
- [Donata Contant](https://github.com/donata-dcz)
- [Helena Akoffon](https://github.com/helenaturning)
- [Marc-Antoine Sadio](https://github.com/kazoookidd)
