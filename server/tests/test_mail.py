import logging
import smtplib
import uuid
from datetime import UTC, datetime

import pytest
from pydantic import SecretStr

from app import mail
from app.config import Settings
from app.db import get_session
from app.main import app
from app.models import User

LINK = "http://localhost:8081/verify-email#token=abc.def"


class FakeSmtp:
    """Records what is done on the connection, in order."""

    refuse_login = None

    def __init__(self, host, port, timeout):
        self.calls = [("connect", host, port)]
        FakeSmtp.last = self

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return None

    def starttls(self, context):
        assert context.check_hostname
        self.calls.append(("starttls",))

    def login(self, user, password):
        self.calls.append(("login", user, password))
        if self.refuse_login:
            raise self.refuse_login

    def send_message(self, message):
        self.calls.append(("send",))
        self.message = message


@pytest.fixture
def gmail(monkeypatch):
    settings = Settings(smtp_user="area@gmail.com", smtp_password=SecretStr("app-password"))
    monkeypatch.setattr(mail, "get_settings", lambda: settings)
    monkeypatch.setattr(mail.smtplib, "SMTP", FakeSmtp)
    monkeypatch.setattr(FakeSmtp, "refuse_login", None)


def test_the_email_goes_through_gmail_encrypted_before_the_password(gmail):
    mail.send_confirmation("helena@example.com", "helena", LINK, "fr")
    sent = FakeSmtp.last
    assert sent.calls == [
        ("connect", "smtp.gmail.com", 587),
        ("starttls",),
        ("login", "area@gmail.com", "app-password"),
        ("send",),
    ]
    assert sent.message["To"] == "helena@example.com"
    assert sent.message["Subject"] == "Confirmez votre adresse email"
    assert LINK in sent.message.get_content()


def test_the_email_follows_the_language(gmail):
    mail.send_confirmation("helena@example.com", "helena", LINK, "en")
    assert FakeSmtp.last.message["Subject"] == "Confirm your email address"


@pytest.mark.parametrize(
    "refusal", [smtplib.SMTPAuthenticationError(535, b"refused"), smtplib.SMTPServerDisconnected("closed")]
)
def test_a_refused_password_is_logged_without_secrets(gmail, monkeypatch, caplog, refusal):
    monkeypatch.setattr(FakeSmtp, "refuse_login", refusal)
    with caplog.at_level(logging.ERROR, logger="uvicorn.error"):
        mail.send_confirmation("helena@example.com", "helena", LINK, "fr")
    assert "login refused" in caplog.text
    assert "app-password" not in caplog.text and "abc.def" not in caplog.text


def test_without_an_account_the_link_is_printed(capsys):
    mail.send_confirmation("helena@example.com", "helena", LINK, "fr")
    assert LINK in capsys.readouterr().out


@pytest.mark.parametrize("email", ["a@b.fr, c@d.fr", "a@b.fr\nBcc: c@d.fr", "Name <a@b.fr>", "a@b", "ab.fr"])
def test_register_refuses_anything_but_one_address(client, email):
    body = {"username": "helena", "email": email, "password": "motdepasse12!"}
    response = client.post("/auth/register", json=body)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "email"]


@pytest.mark.parametrize("state, mails", [("unknown", 0), ("confirmed", 0), ("unconfirmed", 1)])
def test_resend_never_tells_if_the_account_exists(client, monkeypatch, state, mails):
    user = User(id=uuid.uuid4(), username="helena", email="helena@example.com")
    user.email_confirmed_at = datetime.now(UTC) if state == "confirmed" else None

    class FakeDatabase:
        async def scalar(self, _):
            return None if state == "unknown" else user

    sent = []
    monkeypatch.setattr("app.routers.auth.send_confirmation", lambda *args: sent.append(args))
    app.dependency_overrides[get_session] = lambda: FakeDatabase()
    try:
        response = client.post("/auth/verify-email/resend", json={"email": "helena@example.com"})
    finally:
        app.dependency_overrides.clear()
    assert (response.status_code, response.json()) == (202, None)
    assert len(sent) == mails
