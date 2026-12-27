
"""Google (Gmail): start a workflow on a new email, and send an email.

The user connects their Google account once (OAuth2). The engine then gives
each node the owner's access token in `context.access_token`: this module never
sees a refresh token, a client secret or the database.

Scopes asked (the smallest that cover the nodes): gmail.readonly to read, and
gmail.send to send. Nothing else of the mailbox is reachable.
"""

import base64
import re
from email.message import EmailMessage
from typing import Any

import httpx

from app.registry import (
    ActionNode,
    Event,
    Field,
    NodeContext,
    NodeError,
    Option,
    Output,
    ParamError,
    PollResult,
    ReactionNode,
    Service,
    Text,
)

API = "https://gmail.googleapis.com/gmail/v1/users/me"
MAX_EVENTS_PER_POLL = 25
MAX_PAGES = 4
SNIPPET_LIMIT = 300
SUBJECT_LIMIT = 300
SEND_LIMIT = 100_000

ADDRESS = re.compile(r"^[^\s@,;:<>()\[\]\\\"]+@[^\s@,;:<>()\[\]\\\"]+\.[^\s@,;:<>()\[\]\\\"]+$")
REFERENCE = re.compile(r"\{\{")

RECONNECT = Text(fr="Reconnectez votre compte Google.", en="Connect your Google account again.")

GMAIL_LABELS = (
    Option("", Text(fr="Boîte de réception", en="Inbox")),
    Option("STARRED", Text(fr="Favoris", en="Starred")),
    Option("IMPORTANT", Text(fr="Importants", en="Important")),
    Option("UNREAD", Text(fr="Non lus", en="Unread")),
    Option("DRAFT", Text(fr="Brouillons", en="Drafts")),
    Option("SPAM", Text(fr="Spam", en="Spam")),
    Option("TRASH", Text(fr="Corbeille", en="Trash")),
    Option("CATEGORY_PERSONAL", Text(fr="Principale", en="Primary")),
    Option("CATEGORY_SOCIAL", Text(fr="Réseaux sociaux", en="Social")),
    Option("CATEGORY_PROMOTIONS", Text(fr="Promotions", en="Promotions")),
    Option("CATEGORY_UPDATES", Text(fr="Notifications", en="Updates")),
    Option("CATEGORY_FORUMS", Text(fr="Forums", en="Forums")),
)


def _reason(response: httpx.Response) -> str:
    """What Google says went wrong, when it says it (a short text, never the whole body)."""
    try:
        error = response.json().get("error", {})
    except ValueError:
        return ""
    if not isinstance(error, dict):
        return ""
    reasons = [item.get("reason", "") for item in error.get("errors", []) if isinstance(item, dict)]
    status = error.get("status", "")
    return " ".join(part for part in (*reasons, status) if isinstance(part, str) and part)[:100]


def _call_failed(response: httpx.Response) -> NodeError:
    status = response.status_code
    reason = _reason(response)
    if status == 401:
        return NodeError("Google refused the access: connect the account again.")
    if status == 403:
        if "accessNotConfigured" in reason or "SERVICE_DISABLED" in reason:
            return NodeError(
                "The Gmail API is not enabled in the Google Cloud project: enable it in "
                "APIs & Services > Library, then wait a few minutes."
            )
        if "insufficientPermissions" in reason or "ACCESS_TOKEN_SCOPE_INSUFFICIENT" in reason:
            return NodeError("Google did not give this access: connect the account again and tick every box.")
        return NodeError(f"Google refused ({reason or 403}).")
    if status == 429 or status >= 500:
        return NodeError(f"Google answered {status}.", retryable=True)
    return NodeError(f"Google refused the request ({status}{', ' + reason if reason else ''}).")


async def _get(context: NodeContext, path: str, params: dict[str, Any] | None = None) -> dict:
    if not context.access_token:
        raise NodeError("Google is not connected.")
    try:
        response = await context.http.get(
            API + path,
            params=params,
            headers={"Authorization": f"Bearer {context.access_token}"},
            timeout=15,
        )
    except httpx.HTTPError as error:
        raise NodeError(f"Google could not be reached: {type(error).__name__}.", retryable=True) from error
    if response.status_code == 404:
        raise _NotFound()
    if not response.is_success:
        raise _call_failed(response)
    return response.json()


class _NotFound(Exception):
    pass


def _header(message: dict, name: str) -> str:
    for header in message.get("payload", {}).get("headers", []):
        if header.get("name", "").lower() == name:
            return " ".join(header.get("value", "").split())
    return ""


def _attachments(part: dict) -> list[str]:
    names = []
    if part.get("filename"):
        names.append(part["filename"])
    for child in part.get("parts", []):
        names.extend(_attachments(child))
    return names


def _limit(text: str, size: int) -> str:
    return text if len(text) <= size else text[: size - 1] + "…"


class EmailReceived(ActionNode):
    name = "email_received"
    description = Text(fr="Un nouvel email arrive dans Gmail", en="A new email arrives in Gmail")
    poll_interval = 120

    fields = (
        Field(
            name="label",
            label=Text(fr="Boîte ou catégorie Gmail", en="Gmail mailbox or category"),
            type="select",
            required=False,
            options=GMAIL_LABELS,
        ),
        Field(
            name="has_attachment",
            label=Text(fr="Pièces jointes", en="Attachments"),
            type="select",
            required=False,
            options=(
                Option("", Text(fr="Peu importe", en="Any")),
                Option("yes", Text(fr="Seulement avec une pièce jointe", en="Only with an attachment")),
            ),
        ),
    )

    outputs = (
        Output("message_id", Text(fr="Identifiant de l'email", en="Email id")),
        Output("from", Text(fr="Expéditeur", en="Sender")),
        Output("subject", Text(fr="Objet", en="Subject")),
        Output("snippet", Text(fr="Début du message", en="Start of the message")),
        Output("attachment_names", Text(fr="Noms des pièces jointes", en="Attachment names")),
    )

    def check(self, params: dict[str, str]) -> list[ParamError]:
        return []

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        label = params.get("label", "").strip() or "INBOX"
        history_id = cursor.get("history_id")

        if not history_id:
            # First poll: remember where the mailbox is now, never replay the past.
            profile = await _get(context, "/profile")
            return PollResult([], {"history_id": str(profile["historyId"])})

        ids: list[str] = []
        newest = str(history_id)
        page_token = None

        try:
            for _ in range(MAX_PAGES):
                query: dict[str, Any] = {
                    "startHistoryId": history_id,
                    "historyTypes": "messageAdded",
                    "labelId": label,
                }
                if page_token:
                    query["pageToken"] = page_token

                page = await _get(context, "/history", query)
                newest = str(page.get("historyId", newest))

                for record in page.get("history", []):
                    for added in record.get("messagesAdded", []):
                        message_id = added["message"]["id"]
                        if message_id not in ids:
                            ids.append(message_id)

                page_token = page.get("nextPageToken")
                if not page_token:
                    break

        except _NotFound:
            # Google keeps the history for about a week: after a longer pause, start again from now.
            profile = await _get(context, "/profile")
            return PollResult([], {"history_id": str(profile["historyId"])})

        events = []

        for message_id in ids[:MAX_EVENTS_PER_POLL]:
            try:
                message = await _get(context, f"/messages/{message_id}", {"format": "full"})
            except _NotFound:
                continue

            # Never trigger from sent messages, even if they also have INBOX.
            if "SENT" in message.get("labelIds", []):
                continue

            names = _attachments(message.get("payload", {}))

            if params.get("has_attachment") == "yes" and not names:
                continue

            events.append(_event(message, names))

        return PollResult(events, {"history_id": newest})


def _event(message: dict, names: list[str]) -> Event:
    sender = _header(message, "from")
    subject = _limit(_header(message, "subject"), SUBJECT_LIMIT)

    outputs = {
        "message_id": message["id"],
        "from": sender,
        "subject": subject,
        "snippet": _limit(" ".join(message.get("snippet", "").split()), SNIPPET_LIMIT),
        "attachment_names": ", ".join(names),
    }

    shown = subject or sender or "(sans objet)"

    return Event(
        key=message["id"],
        outputs={name: value for name, value in outputs.items() if value},
        summary=Text(fr=f"Nouvel email : {shown}", en=f"New email: {shown}"),
    )


class SendEmail(ReactionNode):
    name = "send_email"
    description = Text(fr="Envoyer un email depuis Gmail", en="Send an email from Gmail")

    fields = (
        Field(name="to", label=Text(fr="Destinataire", en="Recipient"), placeholder=Text(fr="nom@exemple.fr", en="name@example.com")),
        Field(name="subject", label=Text(fr="Objet", en="Subject")),
        Field(name="body", label=Text(fr="Message", en="Message"), type="textarea"),
    )

    outputs = (Output("message_id", Text(fr="Identifiant de l'email envoyé", en="Id of sent email")),)

    def check(self, params: dict[str, str]) -> list[ParamError]:
        recipient = params["to"].strip()

        if REFERENCE.search(recipient) or ADDRESS.match(recipient):
            return []

        return [
            ParamError(
                "to",
                "V-PARAM-EMAIL",
                Text(fr="Indiquez une seule adresse email valide.", en="Enter one valid email address."),
            )
        ]

    async def execute(self, context: NodeContext, params: dict[str, str]) -> dict[str, str]:
        if not context.access_token:
            raise NodeError("Google is not connected.")

        recipient = params["to"].strip()

        if not ADDRESS.match(recipient):
            raise NodeError("The recipient is not a valid email address.")

        message = EmailMessage()
        message["To"] = recipient

        try:
            message["Subject"] = " ".join(params["subject"].split())[:SUBJECT_LIMIT]
            message.set_content(params["body"][:SEND_LIMIT])
        except ValueError as error:
            raise NodeError("The email could not be written.") from error

        raw = base64.urlsafe_b64encode(message.as_bytes()).decode()

        try:
            response = await context.http.post(
                API + "/messages/send",
                json={"raw": raw},
                headers={"Authorization": f"Bearer {context.access_token}"},
                timeout=15,
            )
        except httpx.HTTPError as error:
            raise NodeError(f"Google could not be reached: {type(error).__name__}.", retryable=True) from error

        if not response.is_success:
            raise _call_failed(response)

        return {"message_id": response.json().get("id", "")}


SERVICE = Service(
    name="google",
    title=Text(fr="Google", en="Google"),
    description=Text(
        fr="Lire et envoyer des emails avec votre compte Gmail.",
        en="Read and send emails with your Gmail account.",
    ),
    auth="oauth2",
    provider="Google",
    actions=(EmailReceived(),),
    reactions=(SendEmail(),),
)
