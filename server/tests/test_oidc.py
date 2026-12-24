import asyncio
import types
import uuid
from urllib.parse import parse_qs, urlparse

import pytest
from fastapi import HTTPException
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app import google
from app.auth import hash_password, make_token
from app.config import get_settings
from app.models import Credential, Identity, User
from app.routers import oidc
from app.routers.auth import user_response
from tests.postgres import TEST_DATABASE_URL, needs_postgres, upgrade, wipe


@pytest.fixture
def configured(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "google_client_id", "client-id")
    monkeypatch.setattr(settings, "google_client_secret", SecretStr("client-secret"))
    monkeypatch.setattr(settings, "api_url", "http://api.test")
    monkeypatch.setattr(settings, "web_url", "http://web.test")


def request_with(**cookies):
    return types.SimpleNamespace(cookies=cookies, headers={})


def start(link_user=None):
    """The state and cookie of a started flow, as login() would set them."""
    state, verifier = "the-state", "the-verifier"
    return state, oidc.make_flow(state, verifier, link_user)


def fake_google(monkeypatch, *, subject="sub-1", email="marc@gmail.com", verified=True, fail=False):
    async def exchange_code(code, *, redirect_uri, verifier):
        assert verifier == "the-verifier"
        if fail:
            raise google.GoogleError("refused")
        return types.SimpleNamespace(access_token="token")

    async def fetch_profile(token):
        return types.SimpleNamespace(subject=subject, email=email, email_verified=verified, name="Marc")

    monkeypatch.setattr(google, "exchange_code", exchange_code)
    monkeypatch.setattr(google, "fetch_profile", fetch_profile)


@pytest.fixture
def migrated():
    asyncio.run(wipe())
    upgrade()


async def run(callback_test):
    engine = create_async_engine(TEST_DATABASE_URL)
    try:
        async with AsyncSession(engine, expire_on_commit=False) as db:
            await callback_test(db)
    finally:
        await engine.dispose()


def location(response):
    return response.headers["location"]


def test_login_redirects_to_google_with_pkce_and_a_state(configured):
    response = asyncio.run(oidc.login(request_with()))
    assert response.status_code == 307
    url = urlparse(location(response))
    query = parse_qs(url.query)
    assert url.netloc == "accounts.google.com"
    assert query["redirect_uri"] == ["http://api.test/auth/oidc/google/callback"]
    assert query["scope"] == ["openid email profile"]
    assert query["code_challenge_method"] == ["S256"]
    assert query["state"] and query["code_challenge"]
    flow = oidc.read_flow(response.headers["set-cookie"].split("oidc_flow=")[1].split(";")[0])
    assert flow["state"] == query["state"][0]
    assert google.challenge_of(flow["verifier"]) == query["code_challenge"][0]
    assert flow["link_user"] is None


def test_login_without_google_credentials_goes_back_to_the_login_page(monkeypatch):
    monkeypatch.setattr(get_settings(), "google_client_id", "")
    response = asyncio.run(oidc.login(request_with()))
    assert location(response).startswith("http://localhost:5173/login?error=oidc")


def test_linking_needs_a_session(configured):
    response = asyncio.run(oidc.login(request_with(), link=True))
    assert "/settings?error=oidc&reason=not_signed_in" in location(response)


def test_pkce_challenge_matches_the_rfc_example():
    verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
    assert google.challenge_of(verifier) == "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"


def test_the_stored_token_is_encrypted():
    from app import crypto

    sealed = crypto.encrypt("ya29.secret")
    assert b"ya29" not in sealed
    assert crypto.decrypt(sealed) == "ya29.secret"
    assert crypto.decrypt(b"not encrypted") is None


@needs_postgres
def test_google_creates_an_account_and_signs_in(migrated, configured, monkeypatch):
    fake_google(monkeypatch)
    state, cookie = start()

    async def check(db):
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert location(response) == "http://web.test/workflows"
        assert "session=" in response.headers["set-cookie"]
        user = await db.scalar(select(User).where(User.email == "marc@gmail.com"))
        assert user.username == "marc" and user.email_confirmed_at is not None
        assert await db.get(Credential, user.id) is None  # no password
        identity = await oidc.linked_google(db, user.id)
        assert identity.subject == "sub-1"
        out = user_response(user, None, identity)
        assert out.oidc == {"provider": "google", "email": "marc@gmail.com"}
        assert out.password_changed_at is None

        # A second time: same account, no duplicate.
        again = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert location(again) == "http://web.test/workflows"
        assert len((await db.scalars(select(User))).all()) == 1

    asyncio.run(run(check))


@needs_postgres
def test_same_email_as_a_local_account_does_not_take_it_over(migrated, configured, monkeypatch):
    fake_google(monkeypatch, email="Marc@Gmail.com")
    state, cookie = start()

    async def check(db):
        victim = User(username="victim", email="marc@gmail.com", email_confirmed_at=None)
        db.add(victim)
        await db.commit()
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert "/login?error=oidc&reason=email_in_use" in location(response)
        assert "session=" not in response.headers.get("set-cookie", "").replace("oidc_flow", "")
        assert await oidc.linked_google(db, victim.id) is None

    asyncio.run(run(check))


@needs_postgres
def test_an_unverified_google_email_is_refused(migrated, configured, monkeypatch):
    fake_google(monkeypatch, verified=False)
    state, cookie = start()

    async def check(db):
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert "reason=email_not_verified" in location(response)
        assert (await db.scalars(select(User))).all() == []

    asyncio.run(run(check))


@needs_postgres
def test_a_wrong_state_denied_access_or_expired_flow_is_refused(migrated, configured, monkeypatch):
    fake_google(monkeypatch)
    state, cookie = start()

    async def check(db):
        wrong = await oidc.callback(request_with(oidc_flow=cookie), code="c", state="other", database=db)
        assert "reason=state" in location(wrong)
        denied = await oidc.callback(request_with(oidc_flow=cookie), error="access_denied", state=state, database=db)
        assert "reason=denied" in location(denied)
        no_cookie = await oidc.callback(request_with(), code="c", state=state, database=db)
        assert "reason=expired" in location(no_cookie)
        assert (await db.scalars(select(User))).all() == []

    asyncio.run(run(check))


@needs_postgres
def test_google_refusing_the_code_is_an_error_not_a_crash(migrated, configured, monkeypatch):
    fake_google(monkeypatch, fail=True)
    state, cookie = start()

    async def check(db):
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert "reason=google" in location(response)

    asyncio.run(run(check))


@needs_postgres
def test_a_signed_in_user_links_google_then_signs_in_with_it(migrated, configured, monkeypatch):
    fake_google(monkeypatch, email="other@gmail.com")

    async def check(db):
        user = User(username="marc", email="marc@example.com", email_confirmed_at=None)
        db.add(user)
        await db.commit()
        state, cookie = start(link_user=user.id)
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert location(response) == "http://web.test/settings?linked=google"
        identity = await oidc.linked_google(db, user.id)
        assert identity.email == "other@gmail.com"  # the Google email may differ from the account's

        state, cookie = start()
        signin = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert location(signin) == "http://web.test/workflows"
        assert len((await db.scalars(select(User))).all()) == 1

    asyncio.run(run(check))


@needs_postgres
def test_a_google_account_linked_elsewhere_cannot_be_linked_again(migrated, configured, monkeypatch):
    fake_google(monkeypatch)

    async def check(db):
        first = User(username="first", email="first@example.com")
        second = User(username="second", email="second@example.com")
        db.add_all([first, second])
        await db.flush()
        db.add(Identity(user_id=first.id, provider="google", subject="sub-1", email="marc@gmail.com"))
        await db.commit()
        state, cookie = start(link_user=second.id)
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert "/settings?error=oidc&reason=already_linked" in location(response)
        assert await oidc.linked_google(db, second.id) is None

    asyncio.run(run(check))


@needs_postgres
def test_unlinking_needs_the_password_and_a_password(migrated):
    async def check(db):
        user = User(username="marc", email="marc@example.com")
        only_google = User(username="g", email="g@example.com")
        db.add_all([user, only_google])
        await db.flush()
        db.add(Credential(user_id=user.id, password_hash=hash_password("motdepasse12!")))
        for owner in (user, only_google):
            db.add(Identity(user_id=owner.id, provider="google", subject=f"s-{owner.username}", email="m@gmail.com"))
        await db.commit()

        with pytest.raises(HTTPException) as wrong:
            await oidc.unlink(oidc.UnlinkBody(password="nope"), user.id, db)
        assert wrong.value.status_code == 403
        with pytest.raises(HTTPException) as locked_out:
            await oidc.unlink(oidc.UnlinkBody(password="x"), only_google.id, db)
        assert locked_out.value.status_code == 409
        assert await oidc.linked_google(db, only_google.id) is not None

        out = await oidc.unlink(oidc.UnlinkBody(password="motdepasse12!"), user.id, db)
        assert out.oidc is None
        assert await oidc.linked_google(db, user.id) is None

    asyncio.run(run(check))


def test_unlinking_needs_a_session(client):
    assert client.request("DELETE", "/auth/oidc/google", json={"password": "x"}).status_code == 401


@needs_postgres
def test_mobile_signs_in_through_its_browser_and_collects_the_session_once(migrated, configured, monkeypatch):
    import hashlib

    fake_google(monkeypatch)
    secret = "phone-secret"
    handoff = hashlib.sha256(secret.encode()).hexdigest()
    state, verifier = "the-state", "the-verifier"
    cookie = oidc.make_flow(state, verifier, None, handoff)

    async def check(db):
        response = await oidc.callback(request_with(oidc_flow=cookie), code="c", state=state, database=db)
        assert response.status_code == 200 and "AREA" in response.body.decode()  # a page, not a redirect
        assert "session=" not in response.headers.get("set-cookie", "").replace("oidc_flow", "")

        with pytest.raises(HTTPException) as wrong:
            await oidc.handoff(oidc.HandoffBody(secret="another"), db)
        assert wrong.value.status_code == 404
        answer = await oidc.handoff(oidc.HandoffBody(secret=secret), db)
        assert answer["email"] == "marc@gmail.com" and answer["oidc"]["provider"] == "google"
        assert answer["access_token"] and answer["token_type"] == "bearer"
        with pytest.raises(HTTPException):  # one use only
            await oidc.handoff(oidc.HandoffBody(secret=secret), db)

    asyncio.run(run(check))


def test_a_malformed_handoff_is_refused_before_google(configured):
    response = asyncio.run(oidc.login(request_with(), handoff="not-a-hash"))
    assert "reason=state" in location(response)
