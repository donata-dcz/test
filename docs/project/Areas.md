# Services, Actions, REActions and workflows

Reference for what AREA connects and how a workflow runs.

## 1. Vocabulary

| Term | Meaning |
|------|---------|
| Service | A third-party system AREA connects to (GitHub, Google, ...) |
| Action | An event detected in a service, for example "an issue is assigned" |
| REAction | A task AREA performs in a service in response |
| Hook | The server component that detects an Action without any client open |
| Workflow | One trigger, at least one reaction overall, and at most one condition |
| AREA | The smallest workflow: one Action and one REAction |
| Run | One execution of a workflow, started by one detected event |

## 2. Services

`OAuth2` means the user grants access and the server stores the delegated credentials needed for unattended hooks.

| Service | Access | Actions | REActions |
|---------|:------:|:-------:|:---------:|
| GitHub | OAuth2 | 3 | 1 |
| Google | OAuth2 | 2 | 2 |
| Discord | OAuth2 | 0 | 2 |
| Notion | OAuth2 | 0 | 2 |
| RSS/HTTP | None | 3 | 0 |
| Timer | None | 2 | 0 |
| **Total** | | **10** | **7** |

Subject targets for a team of 4: services `S = 6 ≥ 5`, with 4 of 6 using OAuth2 (at least half); `A + R = 17 ≥ 10`.

## 3. Actions

Each Action declares its **fields** and **outputs** in the service catalogue (`/about.json`). Its outputs are the keys that later steps can reference as `{{ trigger.<key> }}`.

The dotted Ids in the tables below are shorthand for the separate `service` and `name` fields used by a workflow step.

| Id | Service | Parameters | Published keys |
|----|---------|------------|----------------|
| `github.issue_assigned` | GitHub | `repository`, `assignee` (optional) | `number`, `title`, `url`, `assignee`, `repository`, `labels` |
| `github.issue_labeled` | GitHub | `repository`, `label` | `number`, `title`, `url`, `label`, `repository` |
| `github.repo_starred` | GitHub | `repository` | `stargazer`, `repository`, `stars_count` |
| `google.email_received` | Google | `label`, `has_attachment` (optional) | `message_id`, `from`, `subject`, `snippet`, `attachment_names` |
| `google.calendar_event_upcoming` | Google | `calendar`, `lead_hours` | `event_id`, `title`, `start`, `location` |
| `rss.new_item` | RSS/HTTP | `feed_url` | `item_id`, `title`, `link`, `summary`, `published_at` |
| `rss.new_item_matching` | RSS/HTTP | `feed_url`, `keyword` | `item_id`, `title`, `link`, `summary`, `published_at` |
| `rss.new_json_item` | RSS/HTTP | `url`, `items_path` (optional), `id_field` | `item_id`, `item` (the element, as JSON text) |
| `timer.interval_elapsed` | Timer | `every_minutes` | `fired_at` |
| `timer.date_reached` | Timer | `datetime`, `timezone` | `fired_at` |

## 4. REActions

| Id | Service | Parameters | Published keys |
|----|---------|------------|----------------|
| `github.create_issue` | GitHub | `repository`, `title`, `body` | `number`, `url` |
| `google.drive_save_file` | Google | `folder`, `name`, `source_message_id` | `file_id`, `url` |
| `google.send_email` | Google | `to`, `subject`, `body` | `message_id` |
| `discord.send_channel_message` | Discord | `channel`, `content` | `message_id`, `url` |
| `discord.send_direct_message` | Discord | `user`, `content` | `message_id` |
| `notion.create_page` | Notion | `database`, `title`, `properties` | `page_id`, `url` |
| `notion.append_to_page` | Notion | `page_id`, `content` | `block_id` |

Parameters accept literal text and references such as `{{ trigger.subject }}` or `{{ node_2.file_id }}`.

In a workflow definition, each step identifies its service and Action/REAction separately through `service` and `name`; the dotted Ids in these tables are catalogue shorthand.

!!! note "Security"
    `rss.new_item`, `rss.new_item_matching` and `rss.new_json_item` fetch user-supplied URLs. The server refuses private and loopback addresses, and redirects to them, so a workflow cannot be used to reach internal services. Discord messages are sent with the authorization the user granted to AREA, never with a shared credential.

## 5. Workflow model

A workflow follows the model defined in **Workflow model and validation rules**. The server walks its steps in order once the Action has been detected.

| Node | Role | Limits |
|------|------|--------|
| `trigger` | Represents the Action | Exactly one, always first |
| `reaction` | Represents a REAction | At least one reaction overall; at most 50 steps in total |
| `condition` | Sends execution into one of two branches | At most one, not nested |

Structural rules, checked **when the workflow is saved**:

1. The workflow has one `trigger`, followed by the ordered `reactions` list.
2. It may have at most one `condition`, placed after the `reactions` list.
3. A condition has two branches, `if_true` and `if_false`.
4. Branches end the workflow and never merge or contain another condition.
5. A workflow must have at least one reaction overall; a reaction may be in `reactions` or in either condition branch.
6. When a condition exists, at least one of its branches must contain a reaction. An individual branch may be empty.
7. A reference may only point to a declared output from a step that always runs before the current step.
8. A workflow may contain at most 50 steps in total.

### Condition

# Services, Actions, REActions and workflows

Reference for what AREA connects and how a workflow runs.

## 1. Vocabulary

| Term | Meaning |
|------|---------|
| Service | A third-party system AREA connects to (GitHub, Google, ...) |
| Action | An event detected in a service, for example "an issue is assigned" |
| REAction | A task AREA performs in a service in response |
| Hook | The server component that detects an Action without any client open |
| Workflow | One trigger, at least one reaction overall, and at most one condition |
| AREA | The smallest workflow: one Action and one REAction |
| Run | One execution of a workflow, started by one detected event |

## 2. Services

`OAuth2` means the user grants access and the server stores the delegated credentials needed for unattended hooks.

| Service | Access | Actions | REActions |
|---------|:------:|:-------:|:---------:|
| GitHub | OAuth2 | 3 | 1 |
| Google | OAuth2 | 2 | 2 |
| Discord | OAuth2 | 0 | 2 |
| Notion | OAuth2 | 0 | 2 |
| RSS/HTTP | None | 3 | 0 |
| Timer | None | 2 | 0 |
| **Total** | | **10** | **7** |

Subject targets for a team of 4: services `S = 6 ≥ 5`, with 4 of 6 using OAuth2 (at least half); `A + R = 17 ≥ 10`.

## 3. Actions

Each Action declares its **fields** and **outputs** in the service catalogue (`/about.json`). Its outputs are the keys that later steps can reference as `{{ trigger.<key> }}`.

The dotted Ids in the tables below are shorthand for the separate `service` and `name` fields used by a workflow step.

| Id | Service | Parameters | Published keys |
|----|---------|------------|----------------|
| `github.issue_assigned` | GitHub | `repository`, `assignee` (optional) | `number`, `title`, `url`, `assignee`, `repository`, `labels` |
| `github.issue_labeled` | GitHub | `repository`, `label` | `number`, `title`, `url`, `label`, `repository` |
| `github.repo_starred` | GitHub | `repository` | `stargazer`, `repository`, `stars_count` |
| `google.email_received` | Google | `label`, `has_attachment` (optional) | `message_id`, `from`, `subject`, `snippet`, `attachment_names` |
| `google.calendar_event_upcoming` | Google | `calendar`, `lead_hours` | `event_id`, `title`, `start`, `location` |
| `rss.new_item` | RSS/HTTP | `feed_url` | `item_id`, `title`, `link`, `summary`, `published_at` |
| `rss.new_item_matching` | RSS/HTTP | `feed_url`, `keyword` | `item_id`, `title`, `link`, `summary`, `published_at` |
| `rss.new_json_item` | RSS/HTTP | `url`, `items_path` (optional), `id_field` | `item_id`, `item` (the element, as JSON text) |
| `timer.interval_elapsed` | Timer | `every_minutes` | `fired_at` |
| `timer.date_reached` | Timer | `datetime`, `timezone` | `fired_at` |

## 4. REActions

| Id | Service | Parameters | Published keys |
|----|---------|------------|----------------|
| `github.create_issue` | GitHub | `repository`, `title`, `body` | `number`, `url` |
| `google.drive_save_file` | Google | `folder`, `name`, `source_message_id` | `file_id`, `url` |
| `google.send_email` | Google | `to`, `subject`, `body` | `message_id` |
| `discord.send_channel_message` | Discord | `channel`, `content` | `message_id`, `url` |
| `discord.send_direct_message` | Discord | `user`, `content` | `message_id` |
| `notion.create_page` | Notion | `database`, `title`, `properties` | `page_id`, `url` |
| `notion.append_to_page` | Notion | `page_id`, `content` | `block_id` |

Parameters accept literal text and references such as `{{ trigger.subject }}` or `{{ node_2.file_id }}`.

In a workflow definition, each step identifies its service and Action/REAction separately through `service` and `name`; the dotted Ids in these tables are catalogue shorthand.

!!! note "Security"
    `rss.new_item`, `rss.new_item_matching` and `rss.new_json_item` fetch user-supplied URLs. The server refuses private and loopback addresses, and redirects to them, so a workflow cannot be used to reach internal services. Discord messages are sent with the authorization the user granted to AREA, never with a shared credential.

## 5. Workflow model

A workflow follows the model defined in **Workflow model and validation rules**. The server walks its steps in order once the Action has been detected.

| Node | Role | Limits |
|------|------|--------|
| `trigger` | Represents the Action | Exactly one, always first |
| `reaction` | Represents a REAction | At least one reaction overall; at most 50 steps in total |
| `condition` | Sends execution into one of two branches | At most one, not nested |

Structural rules, checked **when the workflow is saved**:

1. The workflow has one `trigger`, followed by the ordered `reactions` list.
2. It may have at most one `condition`, placed after the `reactions` list.
3. A condition has two branches, `if_true` and `if_false`.
4. Branches end the workflow and never merge or contain another condition.
5. A workflow must have at least one reaction overall; a reaction may be in `reactions` or in either condition branch.
6. When a condition exists, at least one of its branches must contain a reaction. An individual branch may be empty.
7. A reference may only point to a declared output from a step that always runs before the current step.
8. A workflow may contain at most 50 steps in total.

### Condition

```json
{
  "id": "cond_1",
  "left": "trigger.subject",
  "operator": "contains",
  "right": "facture",
  "if_true": [],
  "if_false": [
    {
      "id": "node_2",
      "service": "discord",
      "name": "send_channel_message",
      "params": {
        "channel": "alerts",
        "content": "Facture reçue"
      },
      "on_missing": "fail"
    }
  ]
}
```

Operators: `equals`, `not_equals`, `contains`, `not_contains`.

The `left` value is a key path without braces; `right` is literal text. Comparisons are case-sensitive and do not trim whitespace.

Substitution replaces data only and never evaluates user-supplied code.

### Example (JSON)

```json
{
  "name": "Critical GitHub issues",
  "description": "",
  "trigger": {
    "id": "trigger",
    "service": "github",
    "name": "issue_labeled",
    "params": {
      "repository": "owner/repo",
      "label": "critical"
    },
    "on_missing": "fail"
  },
  "reactions": [
    {
      "id": "node_2",
      "service": "discord",
      "name": "send_channel_message",
      "params": {
        "channel": "alerts",
        "content": "Critical: {{ trigger.title }} {{ trigger.url }}"
      },
      "on_missing": "fail"
    },
    {
      "id": "node_3",
      "service": "notion",
      "name": "create_page",
      "params": {
        "database": "Incidents",
        "title": "{{ trigger.title }}"
      },
      "on_missing": "fail"
    }
  ],
  "condition": null
}
```

### Data between nodes

- Each Action and REAction declares its `fields` and `outputs` in the catalogue (`/about.json`).
- References may use only declared outputs from steps that always run before the current step.
- References to later steps or to the other branch are rejected when the workflow is saved.
- **Missing value at runtime:** each step's `on_missing` setting determines whether the step fails, is skipped, or runs with the missing value replaced by an empty string. The default is `fail`.
- For a condition, a missing `left` value is compared as an empty string.

## 6. Hooks and event identity

| Concern | Rule |
|---------|------|
| Detection | Poll each connected service at a fixed interval; Timer fires from a scheduler |
| Event identity | `service + external_event_id`, stored per workflow |
| Avoiding duplicates | A unique constraint on `(workflow_id, event_id)`; a repeated event is dropped |
| Persistence | A cursor and `last_checked_at` per hook, so a restart resumes without replaying |
| Autonomy | Hooks run in the server, independently of any client |

## 7. Run lifecycle and failure semantics

| Run status | Meaning | Mobile and web label |
|-----------|---------|----------------------|
| `running` | The run is in progress | En cours |
| `succeeded` | Every executed node succeeded | Réussi |
| `failed` | A node failed after its retries | Échec |
| `skipped` | The hook ran but nothing new, or the event was a duplicate | Ignoré |

A workflow that is disabled is shown as **Inactive**; this is a workflow state, not a run status.

- A failing node stops the run; later nodes are not executed and are recorded as not executed.
- Retry policy and idempotency (**ENG-RETRY**): each node execution has the key `run_id + node_id`, so a retry never repeats a side effect. Rate limits such as a Discord 429 are retried with backoff.
- After the last attempt the run moves to a dead-letter store and can be replayed.
- If a service connection expires, the workflows that use it are paused until the user reconnects. The mobile Services screen shows this as "Accès expiré".

## 8. Data model

| Table | Main fields |
|-------|-------------|
| `users` | `id`, `username`, `email`, `email_confirmed_at`, `password_hash` |
| `identities` | `user_id`, `provider`, `subject` (links an OIDC identity to a local user) |
| `service_connections` | `user_id`, `service`, `account_label`, encrypted tokens, `scopes`, `status` (`active`, `expired`, `revoked`) |
| `workflows` | `id`, `owner_id`, `name`, `enabled`, `definition` (JSON), `version` |
| `hook_state` | `workflow_id`, `cursor`, `last_checked_at` |
| `runs` | `id`, `workflow_id`, `status`, `event_id`, `started_at`, `duration_ms`, `error` |
| `node_runs` | `run_id`, `node_id`, `status`, `output` (JSON), `attempts`, `error` |
| `dead_letters` | `run_id`, `node_id`, `payload`, `error`, `replayed_at` |

Tokens are encrypted at rest and never logged (**SYS-SECRETS**).

## 9. Service discovery

The server exposes a machine-readable catalogue, so no client hard-codes services.

```http
GET /about.json
```

Each service entry exposes its `name`, `description`, `auth`, `actions` and `reactions`. Each Action and REAction declares its own `name`, `description`, `fields` and `outputs`. The `fields` describe accepted parameters; `outputs` lists the keys a step publishes and that later steps may reference.

```json
{
  "name": "GitHub",
  "description": "GitHub integration",
  "auth": "oauth2",
  "actions": [
    {
      "name": "issue_labeled",
      "description": "An issue receives a label",
      "fields": [
        {
          "name": "repository",
          "type": "text",
          "required": true
        },
        {
          "name": "label",
          "type": "text",
          "required": true
        }
      ],
      "outputs": [
        { "name": "number" },
        { "name": "title" },
        { "name": "url" },
        { "name": "label" },
        { "name": "repository" }
      ]
    }
  ],
  "reactions": [
    {
      "name": "create_issue",
      "description": "Create a GitHub issue",
      "fields": [],
      "outputs": [
        { "name": "number" },
        { "name": "url" }
      ]
    }
  ]
}
```

## 10. What each component does

AREA is made of three components that talk through one HTTP API, described by an OpenAPI description. The server owns every rule; the clients only present and collect.

- **Application server**: manages accounts (local and external identity provider), service connections and their delegated credentials, the service catalogue, workflow validation when a workflow is saved, hooks, workflow execution, run history, retries and the dead-letter store. It serves the OpenAPI description (`/openapi.json`) with a browsable interface (`/docs`), and a health endpoint that reports the state of each dependency.

- **Web client**: create and edit workflows (workflow builder), list workflows with their last run, enable or disable a workflow, run history and run detail, connect and disconnect services, account management, language and theme.

- **Mobile client**: list workflows with their last run, enable or disable a workflow, run history and run detail, connect and disconnect services, account management, language and theme. It does not create or edit workflows.

## 11. Example workflows

| Name | Trigger | Reactions | Condition |
|------|---------|-----------|-----------|
| Invoices from Gmail | `google.email_received` (label Invoices, with attachment) | `google.drive_save_file`, `discord.send_channel_message` | None |
| Critical GitHub issues | `github.issue_labeled` | `discord.send_channel_message`, `notion.create_page`, `google.send_email`, `github.create_issue` | None |
| Weekly RSS watch | `rss.new_item` | `notion.create_page` | None |
| New repository stars | `github.repo_starred` | `discord.send_channel_message` | None |
| Deadline reminder | `google.calendar_event_upcoming` (24 h) | `discord.send_channel_message` | Event title contains "deadline" |
