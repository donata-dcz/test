import json
import logging
import os
from datetime import UTC, datetime

import httpx
import pytest

from app.connectors.discord import PostWebhookMessage
from app.registry import NodeContext, NodeError

URL = "https://discord.com/api/webhooks/123456/abc-DEF_42"


def context(handler) -> NodeContext:
    return NodeContext(now=datetime.now(UTC), http=httpx.AsyncClient(transport=httpx.MockTransport(handler)))


@pytest.mark.parametrize(
    "url, valid",
    [
        (URL, True),
        ("https://ptb.discord.com/api/webhooks/1/x", True),
        ("http://discord.com/api/webhooks/1/x", False),
        ("https://discord.com.evil.example/api/webhooks/1/x", False),
        ("https://example.com/api/webhooks/1/x", False),
        ("{{ trigger.url }}", False),
    ],
)
def test_only_discord_webhook_urls_are_accepted(url, valid):
    assert (PostWebhookMessage().validate({"webhook_url": url, "message": "hi"}) == []) is valid


@pytest.mark.anyio
async def test_posts_the_message_without_mentions():
    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent.update(url=str(request.url), body=json.loads(request.content))
        return httpx.Response(200, json={"id": "99", "channel_id": "7"})

    outputs = await PostWebhookMessage().execute(context(handler), {"webhook_url": URL, "message": "@everyone hi"})
    assert outputs == {"message_id": "99", "channel_id": "7"}
    assert sent["url"] == URL + "?wait=true"
    assert sent["body"] == {"content": "@everyone hi", "allowed_mentions": {"parse": []}}


@pytest.mark.anyio
@pytest.mark.parametrize("status, retryable", [(429, True), (503, True), (404, False), (302, False)])
async def test_failures_say_whether_to_retry(status, retryable):
    node = PostWebhookMessage()
    with pytest.raises(NodeError) as error:
        await node.execute(context(lambda request: httpx.Response(status)), {"webhook_url": URL, "message": "hi"})
    assert error.value.retryable is retryable
    assert "abc-DEF_42" not in str(error.value)  # the webhook token


@pytest.mark.anyio
async def test_never_posts_elsewhere_even_if_validation_was_skipped():
    def handler(request):
        raise AssertionError("no request expected")

    with pytest.raises(NodeError):
        await PostWebhookMessage().execute(context(handler), {"webhook_url": "https://example.com/x", "message": "hi"})


def test_the_webhook_url_is_declared_secret(client):
    discord = next(item for item in client.get("/services").json() if item["name"] == "discord")
    secret = {field["name"]: field["secret"] for field in discord["reactions"][0]["fields"]}
    assert secret == {"webhook_url": True, "message": False}


@pytest.mark.anyio
async def test_the_webhook_url_is_not_logged(client, caplog):
    caplog.set_level(logging.INFO)  # root logger: the app must silence httpx itself
    ok = context(lambda request: httpx.Response(200, json={"id": "99", "channel_id": "7"}))
    await PostWebhookMessage().execute(ok, {"webhook_url": URL, "message": "hi"})
    assert "abc-DEF_42" not in caplog.text


@pytest.mark.anyio
@pytest.mark.skipif("DISCORD_WEBHOOK_URL" not in os.environ, reason="DISCORD_WEBHOOK_URL is not set")
async def test_posts_to_the_real_discord():
    """End to end: post in a real channel, then read the message back."""
    url = os.environ["DISCORD_WEBHOOK_URL"].strip()
    message = f"AREA test, {datetime.now(UTC):%Y-%m-%d %H:%M:%S} UTC"
    params = {"webhook_url": url, "message": message}
    # Compared outside the assert, so that a failure does not print the URL.
    valid = PostWebhookMessage().validate(params) == []
    assert valid, "DISCORD_WEBHOOK_URL is not a Discord webhook URL"
    async with httpx.AsyncClient() as http:
        outputs = await PostWebhookMessage().execute(NodeContext(now=datetime.now(UTC), http=http), params)
        posted = await http.get(f"{url}/messages/{outputs['message_id']}")
    content = posted.json().get("content")
    assert content == message
