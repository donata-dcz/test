"""Emails, sent through an SMTP account (Gmail by default).

Without SMTP_USER and SMTP_PASSWORD nothing is sent: the link is printed in the
server logs instead, so that the project runs without any account.
"""

import asyncio
import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.config import get_settings
from app.registry.text import Language, Text

logger = logging.getLogger("uvicorn.error")

CONFIRM_SUBJECT = Text(fr="Confirmez votre adresse email", en="Confirm your email address")
CONFIRM_BODY = Text(
    fr="""Bonjour {username},

Pour activer votre compte AREA, ouvrez ce lien :
{link}

Il est valable 24 heures. Si vous n'avez pas créé de compte, ignorez cet email.
""",
    en="""Hello {username},

To activate your AREA account, open this link:
{link}

It is valid for 24 hours. If you did not create an account, ignore this email.
""",
)


def smtp_configured() -> bool:
    settings = get_settings()
    return bool(settings.smtp_user and settings.smtp_password.get_secret_value())


async def smtp_is_up() -> bool:
    """The SMTP server accepts connections. Nothing is sent and no login is tried."""
    settings = get_settings()
    try:
        _, writer = await asyncio.open_connection(settings.smtp_host, settings.smtp_port)
        writer.close()
        await writer.wait_closed()
    except OSError:
        return False
    return True


def send_confirmation(email: str, username: str, link: str, language: Language) -> None:
    """Runs after the response (background task): a failure is logged, never raised."""
    settings = get_settings()
    if not smtp_configured():
        print("Confirmation link for " + email + ": " + link, flush=True)
        return
    try:
        message = EmailMessage()
        message["Subject"] = CONFIRM_SUBJECT.get(language)
        message["From"] = "AREA <" + settings.smtp_user + ">"
        message["To"] = email
        message.set_content(CONFIRM_BODY.get(language).format(username=username, link=link))
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            # The password and the link never travel unencrypted.
            smtp.starttls(context=ssl.create_default_context())
            try:
                smtp.login(settings.smtp_user, settings.smtp_password.get_secret_value())
            except (smtplib.SMTPAuthenticationError, smtplib.SMTPServerDisconnected):
                # Gmail may hang up on a wrong password instead of answering.
                logger.error("Confirmation email not sent: check SMTP_USER and SMTP_PASSWORD, login refused.")
                return
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException, ValueError) as error:
        # Only the type: the details may contain the address.
        logger.error("Confirmation email not sent: %s.", type(error).__name__)
