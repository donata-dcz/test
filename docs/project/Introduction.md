# AREA

AREA brings online services together in workflows that automate repetitive tasks. Choose an event in one service, decide what should happen in response, and let AREA run the workflow for you.

## What AREA does

A workflow connects services through three building blocks:

| Building block | What it does |
|----------------|--------------|
| **Action** | Describes an event AREA detects in a connected service, such as a new issue or incoming message |
| **REAction** | Describes a task AREA performs in a service in response to an Action |
| **Condition** | Optionally chooses between two workflow branches based on execution data |

A hook watches for an Action and starts its workflow. The server runs the
workflow steps in order, passing data from one step to the next. Workflows
run independently of whether the web or mobile client is open.

For example, an issue assigned to you could start a workflow that creates a
task in another service and sends a notification. A condition could choose
which notification to send based on the issue.

## How people use AREA

1. Create an account and connect the services you want to use.
2. In the web client, choose an Action and configure the REActions and any
   condition.
3. Enable the workflow and let the server run it when the Action occurs.
4. In the web or mobile client, review the workflow and its activity.

The web client is where workflows are created and edited. The mobile client
is for listing, enabling or disabling, and monitoring workflows.

## What makes up the product

| Component | Responsibility |
|-----------|----------------|
| **Application server** | Manages accounts and service connections, exposes the API and service catalogue, validates workflows, detects events, and executes workflows |
| **Web client** | Manages the user's AREA workspace and provides the workflow builder |
| **Mobile client** | Provides access to workflow status and activity while on the go |

AREA is designed for local account authentication and external identity
providers. When a connected service needs to act on a user's behalf, the user
authorizes AREA through that service.
