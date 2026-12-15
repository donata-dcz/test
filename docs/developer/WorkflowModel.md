# Workflow model and validation rules

- **Scope:** application server (source of truth), web builder, mobile client

This page defines what a workflow is, how its steps exchange data, who owns
it, and what the server rejects when a workflow is saved. The server enforces
every rule below. The web builder checks some of them earlier to help the
user, but its checks are never trusted.

It formalises the contract already used by the web client
(`web/API_CONTRACT.md`, `web/src/features/workflows/types.ts`) and the
builder form chosen in [ADR 0002](adr/0002-workflow-builder-form.md).

## Vocabulary

| Term | Meaning |
|------|---------|
| Service | A connected platform (GitHub, Google, Discord...) described in `/about.json` |
| Action | An event offered by a service. It is what starts a workflow |
| REAction | An operation offered by a service, run by a workflow |
| Step | One node of a workflow: the trigger or a reaction |
| Trigger | The single step that represents the Action |
| Condition | The optional node that sends the run into one of two branches |
| Branch | The ordered list of reactions run after the condition, `if_true` or `if_false` |
| Key | A value a step publishes, for example `title` for a GitHub issue |
| Reference | A placeholder such as `{{ trigger.title }}` replaced by a key's value at run time |
| Run | One execution of a workflow, started by one occurrence of the Action |

## Shape of a workflow

A workflow is a linear chain, with at most one fork at the end:

```mermaid
flowchart LR
    T[trigger] --> R1[node_2] --> R2[node_3] --> C{cond_1}
    C -- if_true --> A[node_4] --> B[node_5]
    C -- if_false --> D[node_6]
```

1. **One trigger**, always first.
2. **Reactions** (`reactions`), run in the order of the list. There can be
   none when a condition follows.
3. **At most one condition**, placed after the reactions. It compares one
   value and sends the run into `if_true` or `if_false`.
4. **Two branches** of reactions. Each branch ends the workflow: branches
   never merge and never contain another condition.

The model has no maximum number of reactions. A workflow with a single
reaction, or with no condition, is valid. The size limit in rule `V-LIMIT`
protects the server and is not a structural rule.

This shape makes most invalid graphs impossible to express: a second
condition, a nested condition or merging branches have no place in the JSON.

## WorkflowDefinition

This is the body of `POST /workflows` and `PUT /workflows/{id}`.

| Field | Type | Rules |
|-------|------|-------|
| `name` | string | Required, 1 to 100 characters after trimming |
| `description` | string | 0 to 500 characters |
| `trigger` | `StepNode` | Required. Its `id` is `trigger`; it names an **Action** |
| `reactions` | `StepNode[]` | Ordered, may be empty; each names a **REAction** |
| `condition` | `ConditionNode` or `null` | At most one |

### StepNode

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `trigger` for the trigger, `node_<number>` for a reaction, unique in the workflow |
| `service` | string | Name of a service in the catalogue |
| `name` | string | Name of an Action (trigger) or a REAction (other steps) of that service |
| `params` | object of strings | Keys are the step's declared `fields`; values may contain references |
| `on_missing` | `fail`, `skip` or `empty` | What a run does when a reference has no value; default `fail` |

Step numbers only make ids unique. The order of execution is the order of the
lists, never the number: `node_7` may run before `node_3`.

### ConditionNode

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | Always `cond_1` |
| `left` | string | A key path, without braces, for example `trigger.author` |
| `operator` | `equals`, `not_equals`, `contains` or `not_contains` | |
| `right` | string | Literal text, 1 to 500 characters, not blank. Braces in it are plain text |
| `if_true` | `StepNode[]` | Reactions run when the comparison is true |
| `if_false` | `StepNode[]` | Reactions run when it is false |

### Workflow (server response)

The server returns the definition with fields it owns. A client never sends
them: if it does, they are rejected like any unknown field (`V-SHAPE`).

| Field | Type | Meaning |
|-------|------|---------|
| `id` | string | Identifier given by the server |
| `enabled` | boolean | Whether hooks watch the trigger. A new workflow starts disabled |
| `updated_at` | ISO 8601 date | Last save |
| `disabled_at` | ISO 8601 date or `null` | When it was last disabled, by the user or by the server |
| `last_run` | `LastRun` or `null` | Summary of the latest run |

## Data between steps

### Declared keys

Each Action and REAction declares in the catalogue (`/about.json`) the
**fields** it takes and the **outputs** it publishes:

```json
{
  "name": "issue_labeled",
  "description": "Issue labeled",
  "fields": [
    { "name": "repository", "label": "Repository", "type": "text", "required": true },
    { "name": "label", "label": "Label", "type": "text", "required": true }
  ],
  "outputs": [
    { "name": "title" }, { "name": "url" }, { "name": "author" }, { "name": "labels" }
  ]
}
```

A step publishes exactly its declared outputs, under its own id:
`trigger.title`, `node_2.page_url`. A key that is not declared cannot be
referenced, even if the provider's API returns it.

### References

A reference is written `{{ <step id>.<key> }}`. Spaces inside the braces are
optional. It can appear anywhere in a text parameter:
`"Critical issue: {{ trigger.title }} ({{ trigger.url }})"`.

A step can reference the keys of the steps that **always run before it**:

| Step | Can reference |
|------|---------------|
| A reaction of `reactions` | The trigger and the reactions before it in the list |
| The condition (`left`) | The trigger and every reaction of `reactions` |
| A reaction of a branch | The trigger, every reaction of `reactions`, and the reactions before it in the same branch |

It can never reference itself, a later step, or a step of the other branch.

### Substitution at run time

- Substitution only replaces text. Nothing in a parameter is evaluated: no
  expression, no code, no function call.
- A value is inserted as text. Numbers are written in decimal, lists are
  joined with `, `, dates in ISO 8601.
- An inserted value is not scanned again. If an email subject contains
  `{{ node_2.secret }}`, that text is sent as is and is never resolved.
- A value is **missing** when the key was not published at run time or is
  `null`. An empty string is a value, not a missing one.

### Missing values

Each step chooses what happens when one of its references is missing
(`on_missing`):

| `on_missing` | Effect on the step | Effect on the run |
|--------------|--------------------|-------------------|
| `fail` (default) | Not executed, status `failed` | Stops, status `failed` |
| `skip` | Not executed, status `skipped`; publishes nothing | Continues with the next step |
| `empty` | Executed, the missing value replaced with `""` | Continues |

A skipped step publishes no key, so a later step that references it meets a
missing value and applies its own `on_missing`. The result is the same on
every run with the same data.

For the condition, a missing `left` value is compared as `""`.

### Condition evaluation

Both sides are compared as text, case-sensitive, without trimming:

| Operator | True when |
|----------|-----------|
| `equals` | `left` equals `right` |
| `not_equals` | `left` differs from `right` |
| `contains` | `right` appears in `left` |
| `not_contains` | `right` does not appear in `left` |

A list value is compared after being joined with `, ` (so `contains` on
`trigger.labels` works as expected).

## Ownership

- A workflow belongs to exactly one user: the one whose session created it.
  The owner comes from the session, never from the request body, and never
  changes.
- Every read, update, enable, disable and delete checks the owner. A workflow
  of another user answers `404`, as if it did not exist, so ids cannot be
  probed.
- A step can only use a service that needs an account (`auth: oauth2`) if the
  owner has connected that service. The run uses the owner's connection,
  never another user's.
- When the owner disconnects a service, or its access expires, the server
  disables every workflow that uses it and sets `disabled_at`.
- When the owner deletes their account, their workflows and runs are deleted.

## Validation rules

The server checks these rules on `POST /workflows` and `PUT /workflows/{id}`.
It reports **every** broken rule in one `422` answer, in FastAPI's format,
so the builder can show each error next to its step:

```json
{
  "detail": [
    {
      "type": "V-REF-KEY",
      "loc": ["body", "reactions", 0, "params", "message"],
      "msg": "{{ node_3.url }} is not published by any earlier step."
    }
  ]
}
```

`loc` locates the error: `["body", "name"]`,
`["body", "trigger", "params", "<field>"]`,
`["body", "reactions", <index>, ...]`, `["body", "condition", "left"]`,
`["body", "condition", "if_true", <index>, ...]`. An error on a whole step
stops at the step (`["body", "reactions", 1]`). `type` is a stable code for
tests and translations; `msg` is written in the language of
`Accept-Language`.

### Structure

| Code | Rule | Why |
|------|------|-----|
| `V-SHAPE` | The body matches the JSON schema below: no unknown field, right types | A typo such as `on_mising` would otherwise be silently dropped |
| `V-NAME` | `name` is not empty after trimming, at most 100 characters; `description` at most 500 | Workflows are listed by name on web and mobile |
| `V-TRIGGER` | `trigger` is present and its `id` is `trigger` | Every run starts from exactly one Action |
| `V-REACTION-COUNT` | The workflow has at least one reaction, in `reactions` or in a branch | A workflow that does nothing wastes a hook and misleads the user |
| `V-IDS` | Reaction ids match `node_<number>`, the condition id is `cond_1`, and no id appears twice | References name steps by id, so an id must point to one step |
| `V-BRANCHES` | When a condition exists, at least one of `if_true` and `if_false` is not empty | A condition whose two branches are empty changes nothing |
| `V-LIMIT` | At most 50 steps in total, at most 10,000 characters per parameter | Protects the server and the providers; not a structural maximum |

An empty branch is valid: it means "do nothing more in that case", for
example "post on Discord only if the author is in the team".

### Catalogue

| Code | Rule | Why |
|------|------|-----|
| `V-CATALOG` | `service` and `name` exist in the catalogue, as an Action for the trigger and a REAction for every other step | The server cannot run what it does not implement |
| `V-PARAM-UNKNOWN` | Every key of `params` is a declared field of the step | Unknown parameters are typos or attempts to pass data the connector does not expect |
| `V-PARAM-REQUIRED` | Every required field is present and not empty after trimming | The step would fail at every run |
| `V-PARAM-NUMBER` | A `number` field holds a number, or only references | Checked at save time rather than at 3 a.m. during a run |
| `V-PARAM-SELECT` | A `select` field holds one of its `options`, and no reference | The list of choices is closed |
| `V-PARAM-URL` | A URL the server fetches for the user (RSS feed, JSON API) is http or https on port 80 or 443, without credentials, and not a private address | The server must not be usable to reach internal services |
| `V-CONNECTION` | Every step on an `oauth2` service uses a service the owner has connected | The run could never authenticate |

### References

| Code | Rule | Why |
|------|------|-----|
| `V-REF-SYNTAX` | Every `{{ ... }}` in a parameter is a valid reference `{{ <step id>.<key> }}` | A broken placeholder would reach the provider as raw text |
| `V-REF-STEP` | The step id of a reference exists in the workflow | Nothing could supply the value |
| `V-REF-ORDER` | The referenced step always runs before the current step (table in [References](#references)) | Its value does not exist yet, or never exists on this path |
| `V-REF-KEY` | The key is declared in the outputs of the referenced step | Required by the subject: undeclared keys are rejected at save time |
| `V-COND-LEFT` | `left` is a key path `<step id>.<key>` allowed for the condition, without braces | The condition compares one known value |
| `V-COND-OPERATOR` | `operator` is one of the four operators | Closed list, evaluated by the server |
| `V-COND-RIGHT` | `right` is not blank, at most 500 characters | A comparison with nothing is almost always a forgotten field |

### Enabling

`PATCH /workflows/{id}` with `{ "enabled": true }` checks `V-CONNECTION`
again, since a connection may have expired after the save. A workflow that
fails it stays disabled and the answer is `422` with
`loc: ["body", "enabled"]`.

## Examples

### Minimal valid workflow (an AREA)

```json
{
  "name": "Thank new stargazers",
  "description": "",
  "trigger": {
    "id": "trigger",
    "service": "github",
    "name": "new_star",
    "params": { "repository": "area-g500/area" },
    "on_missing": "fail"
  },
  "reactions": [
    {
      "id": "node_2",
      "service": "discord",
      "name": "post_message",
      "params": { "channel": "#general", "message": "Thanks {{ trigger.stargazer }}!" },
      "on_missing": "empty"
    }
  ],
  "condition": null
}
```

### Workflow with a condition and five reactions

```json
{
  "name": "Critical GitHub issues",
  "description": "When an issue gets the critical label",
  "trigger": {
    "id": "trigger",
    "service": "github",
    "name": "issue_labeled",
    "params": { "repository": "area-g500/area", "label": "critical" },
    "on_missing": "fail"
  },
  "reactions": [
    {
      "id": "node_2",
      "service": "notion",
      "name": "create_page",
      "params": { "database": "Incidents", "title": "{{ trigger.title }}" },
      "on_missing": "fail"
    },
    {
      "id": "node_3",
      "service": "discord",
      "name": "post_message",
      "params": {
        "channel": "#incidents",
        "message": "Critical issue: {{ trigger.title }} ({{ node_2.page_url }})"
      },
      "on_missing": "fail"
    }
  ],
  "condition": {
    "id": "cond_1",
    "left": "trigger.author",
    "operator": "contains",
    "right": "area-team",
    "if_true": [
      {
        "id": "node_4",
        "service": "google",
        "name": "send_email",
        "params": {
          "to": "oncall@example.com",
          "subject": "{{ trigger.title }}",
          "body": "{{ trigger.url }}"
        },
        "on_missing": "fail"
      },
      {
        "id": "node_5",
        "service": "discord",
        "name": "post_message",
        "params": { "channel": "#on-call", "message": "Mail sent: {{ node_4.message_id }}" },
        "on_missing": "skip"
      }
    ],
    "if_false": [
      {
        "id": "node_6",
        "service": "github",
        "name": "comment_issue",
        "params": {
          "repository": "area-g500/area",
          "issue": "{{ trigger.url }}",
          "body": "Could you describe the steps to reproduce?"
        },
        "on_missing": "fail"
      }
    ]
  }
}
```

### Rejected workflows

Each example changes one thing in the workflow above.

| Change | Answer (`type`, `loc`) |
|--------|------------------------|
| `node_3.message` uses `{{ node_4.message_id }}` | `V-REF-ORDER`, `["body", "reactions", 1, "params", "message"]`: `node_4` runs later, in a branch |
| `node_6.body` uses `{{ node_5.message_url }}` | `V-REF-ORDER`, `["body", "condition", "if_false", 0, "params", "body"]`: `node_5` is in the other branch |
| `node_2.title` uses `{{ trigger.body }}` | `V-REF-KEY`, `["body", "reactions", 0, "params", "title"]`: `issue_labeled` does not publish `body` |
| `node_3.message` uses `{{ trigger.title` | `V-REF-SYNTAX`, `["body", "reactions", 1, "params", "message"]` |
| `node_4` has `"id": "node_2"` | `V-IDS`, `["body", "condition", "if_true", 0, "id"]` |
| The trigger is `discord` / `post_message` | `V-CATALOG`, `["body", "trigger"]`: a REAction cannot start a workflow |
| `node_2` has no `database` | `V-PARAM-REQUIRED`, `["body", "reactions", 0, "params", "database"]` |
| `left` is `{{ trigger.author }}` | `V-COND-LEFT`, `["body", "condition", "left"]`: a key path, without braces |
| `if_true` and `if_false` are both `[]` | `V-BRANCHES`, `["body", "condition"]` |
| A branch reaction holds a `condition` field | `V-SHAPE`: conditions cannot be nested |
| The owner has not connected Notion | `V-CONNECTION`, `["body", "reactions", 0]` |

## JSON schema

This schema covers the structural rules (`V-SHAPE`, and the parts of
`V-NAME`, `V-TRIGGER`, `V-IDS`, `V-COND-RIGHT` and `V-LIMIT` a schema can
express). The
rules that depend on the catalogue, on the order of steps or on the owner
are checked by the server code.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://area.example/schemas/workflow-definition.json",
  "title": "WorkflowDefinition",
  "type": "object",
  "additionalProperties": false,
  "required": ["name", "description", "trigger", "reactions", "condition"],
  "properties": {
    "name": { "type": "string", "minLength": 1, "maxLength": 100, "pattern": "\\S" },
    "description": { "type": "string", "maxLength": 500 },
    "trigger": {
      "allOf": [
        { "$ref": "#/$defs/step" },
        { "properties": { "id": { "const": "trigger" } } }
      ]
    },
    "reactions": { "type": "array", "items": { "$ref": "#/$defs/reaction" }, "maxItems": 49 },
    "condition": {
      "oneOf": [{ "type": "null" }, { "$ref": "#/$defs/condition" }]
    }
  },
  "$defs": {
    "step": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "service", "name", "params"],
      "properties": {
        "id": { "type": "string" },
        "service": { "type": "string", "minLength": 1, "maxLength": 64 },
        "name": { "type": "string", "minLength": 1, "maxLength": 64 },
        "params": {
          "type": "object",
          "additionalProperties": { "type": "string", "maxLength": 10000 }
        },
        "on_missing": { "enum": ["fail", "skip", "empty"], "default": "fail" }
      }
    },
    "reaction": {
      "allOf": [
        { "$ref": "#/$defs/step" },
        { "properties": { "id": { "type": "string", "pattern": "^node_[0-9]+$" } } }
      ]
    },
    "condition": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "left", "operator", "right", "if_true", "if_false"],
      "properties": {
        "id": { "const": "cond_1" },
        "left": { "type": "string", "pattern": "^[A-Za-z_][A-Za-z0-9_]*\\.[A-Za-z_][A-Za-z0-9_]*$" },
        "operator": { "enum": ["equals", "not_equals", "contains", "not_contains"] },
        "right": { "type": "string", "minLength": 1, "maxLength": 500, "pattern": "\\S" },
        "if_true": { "type": "array", "items": { "$ref": "#/$defs/reaction" } },
        "if_false": { "type": "array", "items": { "$ref": "#/$defs/reaction" } }
      }
    }
  }
}
```

The server implements this schema with Pydantic models
(`extra="forbid"`), so the OpenAPI description it publishes stays the
reference for clients.

## Checks shared with the web builder

| Rule | Server | Web builder today |
|------|--------|-------------------|
| `V-NAME` (empty name) | Yes | Yes |
| `V-PARAM-REQUIRED` | Yes | Yes |
| `V-REF-KEY`, `V-REF-ORDER` | Yes | Yes (`availableKeys`) |
| `V-COND-LEFT`, `V-COND-RIGHT` (empty) | Yes | Yes |
| `V-BRANCHES` | Yes | No: to add |
| `V-REF-SYNTAX` | Yes | No: a malformed `{{` is not reported |
| `V-PARAM-NUMBER`, `V-PARAM-SELECT` | Yes | Through the form controls |
| `V-CONNECTION` | Yes | Through the catalogue (only connected services are offered) |

## Final decisions

- **Branches:** an individual branch may be empty, provided the other branch
  is not empty (`V-BRANCHES`). A condition with two empty branches is rejected.
- **Clients:** the mobile client reads workflows and toggles `enabled`. It
  must handle a `422` response when enabling a workflow if a service
  connection has expired.
- **Server:** `/about.json` and `GET /services` now return `fields` and
  `outputs` for every Action and REAction, generated from the connector
  registry ([Connectors](Connectors.md)).
