import asyncio

import pytest
from pydantic import SecretStr

from app import mail
from app.config import Settings
from app.routers import health

ALL_OFF = {"database": "ok", "scheduler": "disabled", "runner": "disabled", "smtp": "disabled"}


class Task:
    """Stands for a background task: only done() is read."""

    def __init__(self, finished: bool) -> None:
        self.finished = finished

    def done(self) -> bool:
        return self.finished


async def up() -> bool:
    return True


async def down() -> bool:
    return False


async def hangs() -> bool:
    await asyncio.sleep(60)
    return True


@pytest.fixture
def smtp_configured(monkeypatch):
    monkeypatch.setattr(health, "smtp_configured", lambda: True)


def test_healthz_ok_with_the_background_tasks_and_emails_turned_off(client):
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "checks": ALL_OFF}


def test_healthz_503_when_database_is_down(client, monkeypatch):
    monkeypatch.setattr(health, "database_is_up", down)
    response = client.get("/healthz")
    assert response.status_code == 503
    assert response.json() == {"status": "down", "checks": {**ALL_OFF, "database": "down"}}


def test_healthz_ok_while_the_scheduler_and_the_runner_loop(client, monkeypatch):
    monkeypatch.setattr(client.app.state, "background", {"scheduler": Task(False), "runner": Task(False)})
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json()["checks"] == {**ALL_OFF, "scheduler": "ok", "runner": "ok"}


def test_healthz_503_when_a_background_task_has_stopped(client, monkeypatch):
    monkeypatch.setattr(client.app.state, "background", {"scheduler": Task(False), "runner": Task(True)})
    response = client.get("/healthz")
    assert response.status_code == 503
    assert response.json()["checks"] == {**ALL_OFF, "scheduler": "ok", "runner": "down"}


def test_healthz_checks_the_smtp_server_once_configured(client, monkeypatch, smtp_configured):
    monkeypatch.setattr(health, "smtp_is_up", up)
    assert client.get("/healthz").json()["checks"]["smtp"] == "ok"

    monkeypatch.setattr(health, "smtp_is_up", down)
    response = client.get("/healthz")
    assert response.status_code == 503
    assert response.json()["checks"]["smtp"] == "down"


def test_healthz_does_not_wait_for_a_dependency_that_hangs(client, monkeypatch, smtp_configured):
    monkeypatch.setattr(health, "TIMEOUT", 0.05)
    monkeypatch.setattr(health, "database_is_up", hangs)
    monkeypatch.setattr(health, "smtp_is_up", hangs)
    response = client.get("/healthz")
    assert response.status_code == 503
    assert response.json()["checks"] == {**ALL_OFF, "database": "down", "smtp": "down"}


def test_smtp_is_configured_only_with_a_user_and_a_password(monkeypatch):
    for user, password, expected in [("", "", False), ("area@gmail.com", "", False), ("area@gmail.com", "pw", True)]:
        settings = Settings(smtp_user=user, smtp_password=SecretStr(password))
        monkeypatch.setattr(mail, "get_settings", lambda settings=settings: settings)
        assert mail.smtp_configured() is expected


@pytest.mark.anyio
async def test_smtp_is_up_only_when_the_server_accepts_connections(monkeypatch):
    listener = await asyncio.start_server(lambda reader, writer: writer.close(), "127.0.0.1", 0)
    port = listener.sockets[0].getsockname()[1]
    monkeypatch.setattr(mail, "get_settings", lambda: Settings(smtp_host="127.0.0.1", smtp_port=port))
    assert await mail.smtp_is_up() is True

    listener.close()
    await listener.wait_closed()
    assert await mail.smtp_is_up() is False


@pytest.mark.anyio
async def test_the_version_endpoint_names_the_build(monkeypatch):
    monkeypatch.setattr(health, "get_settings", lambda: Settings(app_version="1.2.3", app_commit="abc1234"))
    assert (await health.version()).model_dump() == {"version": "1.2.3", "commit": "abc1234"}
