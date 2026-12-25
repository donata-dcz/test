# Connectors and the node registry

A **connector** adds a service to AREA: its Actions (events that start a
workflow) and its REActions (operations a workflow runs). Every connector
implements the same interface and is declared in one registry. The registry
is the only catalogue: `/about.json`, `GET /services` and the validation of
workflows all read it. No client and no other file lists services by hand.

| Where | What |
|-------|------|
| `server/app/registry/` | The interface (`nodes.py`), the registry and the catalogue built from it |
| `server/app/connectors/` | One file per service, plus the static list `CONNECTORS` |
| `server/app/main.py` | Builds the registry at start-up |

## The node interface

Every Action and REAction is a class with a description and two duties.

### Description

| Attribute | Type | Meaning |
|-----------|------|---------|
| `name` | `str` | Identifier in workflows, `lower_snake_case`, unique in its service |
| `description` | `Text` | Shown in the builder, in French and English |
| `fields` | `tuple[Field, ...]` | Parameters the user fills in: `text`, `textarea`, `number` or `select` (with `options`) |
| `outputs` | `tuple[Output, ...]` | Keys the node publishes, referenced as `{{ step_id.key }}` |

These attributes are exactly what clients receive in `fields` and `outputs`
(see [the workflow model](WorkflowModel.md#declared-keys)). A key that is
not in `outputs` cannot be referenced in a workflow.

A field whose value gives access to something (a webhook URL, a key) is
declared with `secret=True`. See [Secrets](#secrets).

### Validation, when a workflow is saved

`node.validate(params) -> list[ParamError]` runs:

1. the common rules, from the declared fields: `V-PARAM-UNKNOWN`,
   `V-PARAM-REQUIRED`, `V-PARAM-NUMBER`, `V-PARAM-SELECT`, `V-LIMIT`;
2. then, only if they pass, the node's own rules in `check(params)`.

Override `check`, never `validate`. Each error names its field, a stable code
and a message in both languages; the server turns it into a `422`.

### Execution, when a workflow runs

| Kind | Method | Returns |
|------|--------|---------|
| Action (`ActionNode`) | `async poll(context, params, cursor)` | `PollResult(events, cursor)` |
| REAction (`ReactionNode`) | `async execute(context, params)` | `dict` with a value for every declared output |

- `context` (`NodeContext`) holds the current time, a shared HTTP client, the
  owner's language and, for `oauth2` services, the owner's access token.
- `params` of `execute` already have their references replaced.
- An Action returns **every** new occurrence as an `Event`. Its `key` must be
  the same each time the same occurrence is seen: the engine stores it in
  `hook_events` and ignores a key it has already seen.
- The `cursor` is stored in `hook_states.cursor` and given back at the next
  poll. The first poll (empty cursor) must return no event: enabling a
  workflow never replays the past.
- An Action sets `poll_interval`, the seconds between two polls (300 by
  default). `POLL_INTERVALS` can change it, see [Hooks](Hooks.md).
- Only wait with `await`: blocking code would stop every other connector.
- On failure, raise `NodeError(message, retryable=...)`. `retryable=True`
  means trying later may succeed (rate limit, provider down).

### Downloading a URL chosen by the user

A node that downloads a URL a user typed (a feed, an endpoint) calls
`fetch_public(context.http, url)`, never `context.http` directly. It refuses
anything but http or https on ports 80 and 443, any address that is not
public (including after each redirect), and bodies over 1 MiB. In `check`,
`public_url_error(url)` gives the same verdict at save time.

## Adding a connector

1. Create `server/app/connectors/<service>.py` with your node classes and a
   `SERVICE = Service(...)`.
2. Add it to `CONNECTORS` in `server/app/connectors/__init__.py`.
3. Add its tests in `server/tests/test_<service>.py`, with a mocked provider
   (`httpx.MockTransport`): success and failure.

Nothing else changes: not the engine, not the routes, not the clients. A
connector commit only touches `app/connectors/` and its tests.

```python
class PostWebhookMessage(ReactionNode):
    name = "post_webhook_message"
    description = Text(fr="Publier un message", en="Post a message")
    fields = (Field("webhook_url", Text(fr="URL du webhook", en="Webhook URL")),
              Field("message", Text(fr="Message", en="Message"), type="textarea"))
    outputs = (Output("message_id", Text(fr="Identifiant", en="Id")),)

    def check(self, params):
        ...  # rules specific to this node

    async def execute(self, context, params):
        ...
        return {"message_id": "..."}


SERVICE = Service(name="discord", title=Text(fr="Discord", en="Discord"),
                  description=Text(fr="...", en="..."), auth="none",
                  reactions=(PostWebhookMessage(),))
```

## Secrets

| Rule | State |
|------|-------|
| The catalogue marks the field with `"secret": true`, so clients mask it | Done on the server; clients still have to read it |
| A secret is never logged, nor put in a `NodeError` message (`httpx` request logs are silenced at start-up) | Done, tested in `tests/test_discord.py` |
| A secret is encrypted before it is stored, like the OAuth2 tokens of `service_connections`, and never returned in clear by the API | To do with the workflow API: nothing stores workflows or tokens yet |

The last rule also applies to the copy of the workflow kept in
`executions.definition`.

## Rules enforced automatically

| Rule | Checked by |
|------|------------|
| Names are `lower_snake_case`, unique; select fields have options; `oauth2` services name a provider | The registry, at start-up: the server refuses to start |
| Nothing is registered after start-up | The registry is frozen once built |
| No dynamic loading (`importlib`, entry points, `exec`, `eval`) | `tests/test_architecture.py` |
| Only start-up imports the connectors; connectors only import `app.registry` | `tests/test_architecture.py` |
| `/about.json` and `GET /services` list exactly the registry | `tests/test_about.py` |

## Available connectors

| Service | Actions | REActions | Account |
|---------|---------|-----------|---------|
| `timer` | `daily`, `weekly` (hour in UTC) | | none |
| `rss` | `new_item`, `new_item_matching` (public RSS or Atom feed), `new_json_item` (public JSON API) | | none |
| `discord` | | `post_webhook_message` (Discord webhook URLs only, mentions disabled) | none (webhook) |

### Discord: why a webhook

| Mode | For | Against |
|------|-----|---------|
| **Webhook URL** (chosen) | Works without an account, a bot or a Discord application. One URL gives access to one channel only, and can be revoked in Discord | Can only post. The user copies the URL by hand |
| OAuth2, scope `webhook.incoming` | The user picks the channel on Discord's consent screen, nothing to copy | Needs the OAuth2 flow, which the server does not have yet. Can only post too |
| Bot token | Posts in any channel and can read messages, so it allows a trigger | One shared token opens every server the bot joined: the server would have to check that the user owns the channel. Reading message text needs Discord's privileged "message content" intent |

**No trigger.** A webhook cannot read a channel. A "new message" Action would
need the bot, so it is left out.

**Moving to OAuth2 later.** `webhook.incoming` gives the same kind of webhook
URL, so the way messages are sent would not change.

**Service count.** Discord no longer counts as an OAuth2 service. With the 6
services of the [plan](../project/Plan.md), 3 remain through OAuth2 (Google,
GitHub, Notion): exactly the half the subject requires.

**Try it for real.** In Discord: channel settings, Integrations, Webhooks, New
webhook, Copy URL. Then, from `server/`:

```sh
read -rs DISCORD_WEBHOOK_URL && export DISCORD_WEBHOOK_URL   # paste, then Enter
python -m pytest tests/test_discord.py -k real
unset DISCORD_WEBHOOK_URL
```

The test posts a message in the channel and reads it back. It is skipped when
the variable is not set. Never commit the URL.


## Services with an account (OAuth2): Google

A service declared with `auth="oauth2"` and a `provider` is connected by each
user once. The connector never handles tokens: the engine puts the owner's
access token in `context.access_token` just before each call
(`server/app/tokens.py`).

| Step | Where |
|------|-------|
| `POST /services/{service}/connect` returns the Google consent address (PKCE S256, `access_type=offline`) | `server/app/routers/oauth.py` |
| Google sends the browser back; the web client (or the server, for mobile) posts `code` and `state` | same |
| Tokens are encrypted (Fernet, key from `TOKEN_ENCRYPTION_KEY` or `SECRET_KEY`) and stored in `service_connections` | `server/app/crypto.py` |
| Before each poll or step the token is refreshed if it ends within 2 minutes | `server/app/tokens.py` |
| A refused refresh (`invalid_grant`) sets the connection to `expired`; the node fails with "connect the account again" and is not retried | same |
| `DELETE /services/{service}/connection` revokes the access at Google, forgets the tokens and pauses the workflows that use the service | `server/app/routers/oauth.py` |

The Google connector asks only `gmail.readonly` (trigger) and `gmail.send`
(REAction). The person may untick one on Google's screen: the connection
still works for the other, and `denied` lists what is missing.

**Gmail trigger.** The first poll stores the mailbox `historyId` and returns
nothing. Each next poll lists `messagesAdded` since then. If Google no longer
has that history (about a week), the trigger restarts from now. At most 25
emails are reported per poll.

**Production.** `gmail.readonly` is a restricted scope: until Google verifies
the app, only the test users listed in the Google Cloud console can connect.
