"""Discord: post a message through a channel webhook (no account needed).

Why a webhook and not a bot token or OAuth2: docs/developer/Connectors.md.
The webhook URL contains its token, so it is a secret: it never appears in an
error message.
"""

import re

import httpx

from app.registry import (
    Field,
    NodeContext,
    NodeError,
    Output,
    ParamError,
    ReactionNode,
    Service,
    Text,
)

# Only Discord's own webhook URLs: the server never posts to an arbitrary host.
WEBHOOK_URL = re.compile(
    r"^https://(?:(?:canary|ptb)\.)?discord(?:app)?\.com/api/webhooks/\d{1,32}/[\w-]{1,128}$"
)
MAX_MESSAGE = 2000  # Discord's limit for a message


class PostWebhookMessage(ReactionNode):
    name = "post_webhook_message"
    description = Text(
        fr="Publier un message dans un salon, via un webhook",
        en="Post a message in a channel, through a webhook",
    )
    fields = (
        Field(
            name="webhook_url",
            label=Text(fr="URL du webhook du salon", en="Channel webhook URL"),
            placeholder=Text(
                fr="https://discord.com/api/webhooks/...", en="https://discord.com/api/webhooks/..."
            ),
            secret=True,
        ),
        Field(name="message", label=Text(fr="Message", en="Message"), type="textarea"),
    )
    outputs = (
        Output("message_id", Text(fr="Identifiant du message publié", en="Id of the posted message")),
        Output("channel_id", Text(fr="Identifiant du salon", en="Id of the channel")),
    )

    def check(self, params: dict[str, str]) -> list[ParamError]:
        if WEBHOOK_URL.match(params["webhook_url"].strip()):
            return []
        return [
            ParamError(
                "webhook_url",
                "V-PARAM-WEBHOOK",
                Text(
                    fr="Collez l'URL d'un webhook Discord (https://discord.com/api/webhooks/...).",
                    en="Paste a Discord webhook URL (https://discord.com/api/webhooks/...).",
                ),
            )
        ]

    async def execute(self, context: NodeContext, params: dict[str, str]) -> dict[str, str]:
        url = params["webhook_url"].strip()
        if not WEBHOOK_URL.match(url):
            raise NodeError("The webhook URL is not a Discord webhook.")
        try:
            response = await context.http.post(
                url,
                params={"wait": "true"},
                # No @everyone or role pings from data coming out of other services.
                json={"content": params["message"][:MAX_MESSAGE], "allowed_mentions": {"parse": []}},
                timeout=10,
            )
        except httpx.HTTPError as error:
            raise NodeError(f"Discord could not be reached: {type(error).__name__}.", retryable=True)
        if response.status_code == 429 or response.status_code >= 500:
            raise NodeError(f"Discord answered {response.status_code}.", retryable=True)
        if not response.is_success:
            raise NodeError(f"Discord refused the message ({response.status_code}).")
        body = response.json()
        return {"message_id": str(body["id"]), "channel_id": str(body["channel_id"])}


SERVICE = Service(
    name="discord",
    title=Text(fr="Discord", en="Discord"),
    description=Text(fr="Messages dans les salons", en="Messages in channels"),
    auth="none",
    reactions=(PostWebhookMessage(),),
)
