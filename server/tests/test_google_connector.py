import asyncio
import base64
import types
import uuid
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from fastapi import HTTPException
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app import crypto, google
from app.config import get_settings
from app.connectors import build_registry
from app.connectors.google import EmailReceived, SendEmail
from app.models import ServiceConnection, User, Workflow
from app.models.workflow import steps_from_definition
from app.registry import NodeContext, NodeError
from app.routers import oauth
from app.tokens import token_for
from tests.postgres import TEST_DATABASE_URL, needs_postgres, upgrade, wipe

NOW = datetime(2026, 12, 24, tzinfo=UTC)


def context(handler, token="tok"):
    return NodeContext(now=NOW, http=httpx.AsyncClient(transport=httpx.MockTransport(handler)), access_token=token)


def message(id, subject="Hello", files=()):
    return {
        "id": id,
        "snippet": "a  snippet",
        "payload": {
            "headers": [{"name": "From", "value": "Ann <ann@x.org>"}, {"name": "Subject", "value": subject}],
            "parts": [{"filename": name} for name in files],
        },
    }


def test_first_poll_marks_now_and_replays_nothing():
    def handler(request):
        assert request.headers["authorization"] == "Bearer tok"
        return httpx.Response(200, json={"historyId": "100"})

    result = asyncio.run(EmailReceived().poll(context(handler), {}, {}))
    assert result.events == [] and result.cursor == {"history_id": "100"}


def test_next_poll_returns_new_emails_and_filters_attachments():
    def handler(request):
        path = request.url.path
        if path.endswith("/history"):
            assert request.url.params["startHistoryId"] == "100"
            return httpx.Response(200, json={"historyId": "120", "history": [
                {"messagesAdded": [{"message": {"id": "m1"}}, {"message": {"id": "m2"}}]}]})
        return httpx.Response(200, json=message("m1") if path.endswith("m1") else message("m2", "Invoice", ["a.pdf"]))

    result = asyncio.run(EmailReceived().poll(context(handler), {"has_attachment": "yes"}, {"history_id": "100"}))
    assert [e.key for e in result.events] == ["m2"]
    assert result.events[0].outputs["attachment_names"] == "a.pdf"
    assert result.events[0].outputs["snippet"] == "a snippet"
    assert result.cursor == {"history_id": "120"}


def test_an_old_history_restarts_from_now():
    def handler(request):
        if request.url.path.endswith("/history"):
            return httpx.Response(404)
        return httpx.Response(200, json={"historyId": "900"})

    result = asyncio.run(EmailReceived().poll(context(handler), {}, {"history_id": "1"}))
    assert result.events == [] and result.cursor == {"history_id": "900"}


def test_errors_are_classified():
    for status, retryable in ((401, False), (403, False), (429, True), (503, True)):
        with pytest.raises(NodeError) as error:
            asyncio.run(EmailReceived().poll(context(lambda r, s=status: httpx.Response(s)), {}, {}))
        assert error.value.retryable is retryable
    with pytest.raises(NodeError):
        asyncio.run(EmailReceived().poll(context(lambda r: httpx.Response(200), token=None), {}, {}))


def test_a_disabled_gmail_api_is_named_in_the_error():
    body = {"error": {"code": 403, "status": "PERMISSION_DENIED", "errors": [{"reason": "accessNotConfigured"}]}}
    with pytest.raises(NodeError) as error:
        asyncio.run(EmailReceived().poll(context(lambda r: httpx.Response(403, json=body)), {}, {}))
    assert "not enabled" in str(error.value) and error.value.retryable is False


def test_send_email_builds_one_message_and_refuses_bad_recipients():
    sent = {}

    def handler(request):
        sent["raw"] = base64.urlsafe_b64decode(__import__("json").loads(request.content)["raw"]).decode()
        return httpx.Response(200, json={"id": "sent-1"})

    params = {"to": "bob@example.com", "subject": "Hi\r\nBcc: evil@x.org", "body": "Text"}
    out = asyncio.run(SendEmail().execute(context(handler), params))
    assert out == {"message_id": "sent-1"}
    assert "Bcc:" not in sent["raw"].split("\n\n")[0].replace("Subject: Hi Bcc: evil@x.org", "")
    assert SendEmail().validate({**params, "to": "a@b.co, c@d.co"})[0].field == "to"
    assert SendEmail().validate({**params, "to": "{{ trigger.from }}"}) == []
    with pytest.raises(NodeError):
        asyncio.run(SendEmail().execute(context(handler), {**params, "to": "x@y.z\nBcc: a@b.co"}))


def test_the_catalogue_declares_google_as_oauth2():
    service = build_registry().service("google")
    assert service.auth == "oauth2" and service.provider == "Google"


def test_connect_gives_the_authorization_url_with_offline_access(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "google_client_id", "cid")
    monkeypatch.setattr(settings, "google_client_secret", SecretStr("sec"))
    monkeypatch.setattr(settings, "web_url", "http://web.test")
    out = asyncio.run(oauth.connect("google", None, uuid.uuid4(), build_registry()))
    url = out.authorization_url
    assert "access_type=offline" in url and "gmail.readonly" in url and "gmail.send" in url
    assert "redirect_uri=http%3A%2F%2Fweb.test%2Foauth%2Fgoogle%2Fcallback" in url
    assert "code_verifier" not in url
    with pytest.raises(HTTPException) as unknown:
        asyncio.run(oauth.connect("timer", None, uuid.uuid4(), build_registry()))
    assert unknown.value.status_code == 404


def test_a_state_of_another_user_or_service_is_refused():
    state = oauth.make_state(uuid.uuid4(), "google", "web", "verifier")
    assert oauth.read_state(state, "google")["verifier"] == "verifier"
    with pytest.raises(HTTPException):
        oauth.read_state(state, "github")
    with pytest.raises(HTTPException):
        oauth.read_state("garbage", "google")


@pytest.fixture
def migrated():
    asyncio.run(wipe())
    upgrade()


def fake_google(monkeypatch, scopes=None, refresh=True):
    scopes = scopes if scopes is not None else [google.GMAIL_READ, google.GMAIL_SEND, "openid"]

    async def exchange_code(code, *, redirect_uri, verifier):
        assert verifier == "verifier"
        return types.SimpleNamespace(access_token="access-1", refresh_token="refresh-1" if refresh else None,
                                     scopes=scopes, expires_at=NOW + timedelta(hours=1))

    async def fetch_profile(token):
        return types.SimpleNamespace(subject="s", email="marc@gmail.com", email_verified=True, name="M")

    revoked = []

    async def revoke(token):
        revoked.append(token)

    monkeypatch.setattr(google, "exchange_code", exchange_code)
    monkeypatch.setattr(google, "fetch_profile", fetch_profile)
    monkeypatch.setattr(google, "revoke", revoke)
    return revoked


async def with_db(test):
    engine = create_async_engine(TEST_DATABASE_URL)
    try:
        async with AsyncSession(engine, expire_on_commit=False) as db:
            await test(db, async_sessionmaker(engine, expire_on_commit=False))
    finally:
        await engine.dispose()


@needs_postgres
def test_connect_store_encrypted_then_disconnect_pauses_workflows(migrated, monkeypatch):
    revoked = fake_google(monkeypatch)
    registry = build_registry()

    async def check(db, sessions):
        user = User(username="marc", email="marc@example.com")
        db.add(user)
        await db.flush()
        workflow = Workflow(owner_id=user.id, name="Mail me", description="", enabled=True)
        workflow.steps = steps_from_definition({
            "trigger": {"id": "trigger", "service": "google", "name": "email_received"},
            "reactions": [{"id": "node_2", "service": "timer", "name": "x"}]})
        db.add(workflow)
        await db.commit()

        state = oauth.make_state(user.id, "google", "web", "verifier")
        created = await oauth.callback("google", oauth.CallbackBody(code="c", state=state), user.id, registry, db, "fr")
        assert created.account == "marc@gmail.com" and created.status == "connected"
        assert created.denied == [] and created.manage_url
        assert {s.description for s in created.scopes} >= {"Lire vos emails", "Envoyer des emails à votre place"}
        row = await db.scalar(select(ServiceConnection))
        assert b"access-1" not in row.access_token_encrypted
        assert crypto.decrypt(row.refresh_token_encrypted) == "refresh-1"

        other = oauth.make_state(uuid.uuid4(), "google", "web", "verifier")
        with pytest.raises(HTTPException) as stolen:
            await oauth.callback("google", oauth.CallbackBody(code="c", state=other), user.id, registry, db, "fr")
        assert stolen.value.status_code == 400

        await oauth.disconnect("google", user.id, registry, db)
        assert revoked == ["refresh-1"]
        assert (await db.scalars(select(ServiceConnection))).all() == []
        await db.refresh(workflow)
        assert workflow.enabled is False
        with pytest.raises(HTTPException) as gone:
            await oauth.disconnect("google", user.id, registry, db)
        assert gone.value.status_code == 404

    asyncio.run(with_db(check))


@needs_postgres
def test_denying_every_gmail_access_connects_nothing(migrated, monkeypatch):
    revoked = fake_google(monkeypatch, scopes=["openid", "email"])

    async def check(db, sessions):
        user = User(username="marc", email="marc@example.com")
        db.add(user)
        await db.commit()
        state = oauth.make_state(user.id, "google", "web", "verifier")
        with pytest.raises(HTTPException):
            await oauth.callback("google", oauth.CallbackBody(code="c", state=state), user.id, build_registry(), db, "fr")
        assert revoked and (await db.scalars(select(ServiceConnection))).all() == []

    asyncio.run(with_db(check))


@needs_postgres
def test_token_is_refreshed_when_old_and_expired_when_refused(migrated, monkeypatch):
    registry = build_registry()

    async def check(db, sessions):
        user = User(username="marc", email="marc@example.com")
        db.add(user)
        await db.flush()
        db.add(ServiceConnection(
            user_id=user.id, service="google", account="m", access_token_encrypted=crypto.encrypt("old"),
            refresh_token_encrypted=crypto.encrypt("refresh"), token_expires_at=NOW - timedelta(minutes=1), scopes=[]))
        await db.commit()

        assert await token_for(sessions, registry, user.id, "timer", NOW) is None

        async def refresh_ok(token):
            assert token == "refresh"
            return types.SimpleNamespace(access_token="new", refresh_token=None, expires_at=NOW + timedelta(hours=1))

        monkeypatch.setattr(google, "refresh", refresh_ok)
        assert await token_for(sessions, registry, user.id, "google", NOW) == "new"
        # Fresh now: no second call to Google.
        monkeypatch.setattr(google, "refresh", None)
        assert await token_for(sessions, registry, user.id, "google", NOW) == "new"

        async def refresh_revoked(token):
            raise google.GoogleError("revoked", revoked=True)

        monkeypatch.setattr(google, "refresh", refresh_revoked)
        later = NOW + timedelta(hours=2)
        with pytest.raises(NodeError) as expired:
            await token_for(sessions, registry, user.id, "google", later)
        assert expired.value.retryable is False
        row = await db.scalar(select(ServiceConnection))
        await db.refresh(row)
        assert row.status == "expired" and row.expired_at is not None
        with pytest.raises(NodeError):
            await token_for(sessions, registry, user.id, "google", later)
        with pytest.raises(NodeError):
            await token_for(sessions, registry, uuid.uuid4(), "google", later)

    asyncio.run(with_db(check))
