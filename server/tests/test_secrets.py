import asyncio
import logging

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import Settings, SettingsError
from app.db import get_session
from app.main import app
from tests.postgres import TEST_DATABASE_URL, needs_postgres, upgrade, wipe

PASSWORD = "Motdepasse-2026!"
REAL_KEY = "k" * 64


def test_without_a_key_each_start_draws_a_random_one(monkeypatch, caplog):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    with caplog.at_level(logging.WARNING):
        first, second = Settings(_env_file=None), Settings(_env_file=None)
    first_key, second_key = first.secret_key.get_secret_value(), second.secret_key.get_secret_value()
    assert len(first_key) >= 32 and first_key != second_key
    assert "SECRET_KEY is not set" in caplog.text
    assert first_key not in caplog.text


def test_a_long_enough_key_is_kept(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", REAL_KEY)
    assert Settings(_env_file=None).secret_key.get_secret_value() == REAL_KEY


@pytest.mark.parametrize(
    ("key", "reason"),
    [("change-me-in-production-32-bytes-min", "is public"), ("short-but-real-secret", "at least 32")],
)
def test_a_public_or_short_key_stops_the_start_without_showing_it(monkeypatch, key, reason):
    monkeypatch.setenv("SECRET_KEY", key)
    with pytest.raises(SettingsError) as refused:
        Settings(_env_file=None)
    assert reason in str(refused.value)
    assert key not in str(refused.value)


def test_settings_never_show_their_secrets(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", REAL_KEY)
    monkeypatch.setenv("SMTP_PASSWORD", "app-password-1234")
    shown = repr(Settings(_env_file=None))
    assert REAL_KEY not in shown and "app-password-1234" not in shown


@pytest.fixture
def database():
    asyncio.run(wipe())
    upgrade()
    engine = create_async_engine(TEST_DATABASE_URL)
    sessions = async_sessionmaker(engine, expire_on_commit=False)

    async def session():
        async with sessions() as db:
            yield db

    app.dependency_overrides[get_session] = session
    yield
    app.dependency_overrides.clear()
    asyncio.run(engine.dispose())


@needs_postgres
def test_signing_up_and_in_logs_neither_the_password_nor_the_tokens(client, database, monkeypatch, caplog, capfd):
    links = []
    monkeypatch.setattr("app.routers.auth.send_confirmation", lambda email, name, link, language: links.append(link))
    with caplog.at_level(logging.DEBUG):
        registered = client.post(
            "/auth/register", json={"username": "helena", "email": "helena@example.com", "password": PASSWORD}
        )
        confirm_token = links[0].split("token=")[1]
        confirmed = client.post("/auth/verify-email", json={"token": confirm_token})
        signed_in = client.post("/auth/login", json={"email": "helena@example.com", "password": PASSWORD})
        refused = client.post("/auth/login", json={"email": "helena@example.com", "password": PASSWORD + "x"})
    assert (registered.status_code, confirmed.status_code, signed_in.status_code) == (202, 200, 200)
    assert refused.status_code == 401
    access_token = signed_in.json()["access_token"]
    output = caplog.text + "".join(capfd.readouterr())
    for secret in (PASSWORD, confirm_token, access_token):
        assert secret not in output
