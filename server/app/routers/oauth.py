"""Connect a service to the account of the user with OAuth2 (web/API_CONTRACT.md).

1. POST /services/{service}/connect gives the address where the person agrees.
2. The provider sends the browser back with `code` and `state`:
   - web: to the web client's /oauth/{service}/callback, which POSTs both to
     /services/{service}/callback with the person's session;
   - mobile: to this server's GET /oauth/{service}/callback, which finishes the
     connection itself (the `state` is signed and names the user) and shows a
     page that tells the person to go back to the app.
3. DELETE /services/{service}/connection withdraws the access.

The `state` is a signed token naming the user and the service, and it holds the
PKCE verifier encrypted: it is never readable in the address bar.
"""

import html
import uuid
from datetime import UTC, datetime, timedelta
from typing import Literal

import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app import crypto, google
from app.auth import get_current_user
from app.config import get_settings
from app.db import get_session
from app.i18n import request_language
from app.models import ServiceConnection, Workflow, WorkflowStep
from app.registry import Language, Registry
from app.routers.connections import ConnectionOut, connections_of
from app.routers.dependencies import get_registry

router = APIRouter(tags=["connections"])

STATE_MINUTES = 10


class ConnectBody(BaseModel):
    client: Literal["web", "mobile"] = "web"


class AuthorizationOut(BaseModel):
    authorization_url: str


class CallbackBody(BaseModel):
    code: str
    state: str


def oauth_service(registry: Registry, name: str):
    service = registry.service(name)
    if service is None or service.auth != "oauth2":
        raise HTTPException(404, "This service does not need an account.")
    if service.provider != "Google":
        raise HTTPException(404, "This service cannot be connected yet.")
    return service


def redirect_uri(service: str, client: str) -> str:
    settings = get_settings()
    if client == "mobile":
        return settings.api_url.rstrip("/") + f"/oauth/{service}/callback"
    return settings.web_url.rstrip("/") + f"/oauth/{service}/callback"


def make_state(user_id: uuid.UUID, service: str, client: str, verifier: str) -> str:
    content = {
        "sub": str(user_id),
        "service": service,
        "client": client,
        "v": crypto.encrypt(verifier).decode(),
        "exp": datetime.now(UTC) + timedelta(minutes=STATE_MINUTES),
    }
    return jwt.encode(content, get_settings().secret_key.get_secret_value(), algorithm="HS256")


def read_state(state: str, service: str) -> dict:
    try:
        content = jwt.decode(state, get_settings().secret_key.get_secret_value(), algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(400, "Invalid or expired state.")
    if content.get("service") != service:
        raise HTTPException(400, "Invalid or expired state.")
    verifier = crypto.decrypt(content.get("v", "").encode())
    if verifier is None:
        raise HTTPException(400, "Invalid or expired state.")
    content["verifier"] = verifier
    return content


@router.post(
    "/services/{service}/connect",
    response_model=AuthorizationOut,
    responses={401: {"description": "Not signed in"}, 404: {"description": "Not a service with an account"},
               503: {"description": "The server has no Google credentials"}},
    summary="Where the person agrees to give access to a service",
)
async def connect(
    service: str,
    body: ConnectBody | None = None,
    user_id: uuid.UUID = Depends(get_current_user),
    registry: Registry = Depends(get_registry),
):
    oauth_service(registry, service)
    if not google.is_configured():
        raise HTTPException(503, "Google is not configured on this server.")
    client = body.client if body else "web"
    verifier = google.new_verifier()
    url = google.authorization_url(
        redirect_uri=redirect_uri(service, client),
        scopes=google.SERVICE_SCOPES,
        state=make_state(user_id, service, client, verifier),
        verifier=verifier,
        offline=True,
    )
    return AuthorizationOut(authorization_url=url)


async def finish(
    database: AsyncSession, user_id: uuid.UUID, service: str, code: str, state: str
) -> dict:
    """Exchange the code, store the tokens encrypted. Returns the content of the state."""
    content = read_state(state, service)
    if content["sub"] != str(user_id):
        # A state started by somebody else: never attach their access to this account.
        raise HTTPException(400, "Invalid or expired state.")
    try:
        tokens = await google.exchange_code(
            code, redirect_uri=redirect_uri(service, content["client"]), verifier=content["verifier"]
        )
        profile = await google.fetch_profile(tokens.access_token)
    except google.GoogleError as error:
        raise HTTPException(400, "Google refused the connection.") from error

    granted = tokens.scopes
    # The person can untick some accesses at Google: remember which, to tell them.
    denied = [scope for scope in google.SERVICE_SCOPES if scope not in granted and scope not in ("openid", "email")]
    if google.GMAIL_READ in denied and google.GMAIL_SEND in denied:
        await google.revoke(tokens.refresh_token or tokens.access_token)
        raise HTTPException(400, "No access was given.")

    now = datetime.now(UTC)
    connection = await database.scalar(
        select(ServiceConnection).where(ServiceConnection.user_id == user_id, ServiceConnection.service == service)
    )
    if connection is None:
        connection = ServiceConnection(user_id=user_id, service=service, account=profile.email or profile.subject)
        database.add(connection)
    connection.account = profile.email or profile.subject
    connection.status = "connected"
    connection.expired_at = None
    connection.access_token_encrypted = crypto.encrypt(tokens.access_token)
    if tokens.refresh_token:
        connection.refresh_token_encrypted = crypto.encrypt(tokens.refresh_token)
    elif connection.refresh_token_encrypted is None:
        # Without a refresh token the access would die in an hour: better to say so now.
        raise HTTPException(400, "Google gave no long-lived access. Remove AREA at myaccount.google.com/permissions and try again.")
    connection.token_expires_at = tokens.expires_at
    connection.token_refreshed_at = now
    connection.scopes = [scope for scope in granted if scope not in ("openid",)]
    connection.denied = denied
    connection.connected_at = now
    await database.commit()
    return content


@router.post(
    "/services/{service}/callback",
    response_model=ConnectionOut,
    responses={400: {"description": "Invalid state, or Google refused"}, 401: {"description": "Not signed in"}},
    summary="Finish the connection with the code the provider gave",
)
async def callback(
    service: str,
    body: CallbackBody,
    user_id: uuid.UUID = Depends(get_current_user),
    registry: Registry = Depends(get_registry),
    database: AsyncSession = Depends(get_session),
    language: Language = Depends(request_language),
):
    oauth_service(registry, service)
    await finish(database, user_id, service, body.code, body.state)
    [created] = [item for item in await connections_of(user_id, database, language) if item.service == service]
    return created


PAGE = """<!doctype html><html lang="{lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>AREA</title>
<style>body{{font-family:system-ui,sans-serif;max-width:28rem;margin:4rem auto;padding:0 1rem;line-height:1.5}}</style>
</head><body><h1>{title}</h1><p>{text}</p></body></html>"""


def page(language: str, ok: bool) -> HTMLResponse:
    texts = {
        ("fr", True): ("Compte connecté", "Vous pouvez revenir dans l'application AREA."),
        ("fr", False): ("Connexion impossible", "Revenez dans l'application AREA et réessayez."),
        ("en", True): ("Account connected", "You can go back to the AREA app."),
        ("en", False): ("Connection failed", "Go back to the AREA app and try again."),
    }
    title, text = texts[(language if language in ("fr", "en") else "fr", ok)]
    return HTMLResponse(
        PAGE.format(lang=language, title=html.escape(title), text=html.escape(text)),
        status_code=200 if ok else 400,
        headers={"Cache-Control": "no-store"},
    )


@router.get("/oauth/{service}/callback", include_in_schema=False)
async def mobile_callback(
    service: str,
    code: str = "",
    state: str = "",
    error: str = "",
    registry: Registry = Depends(get_registry),
    database: AsyncSession = Depends(get_session),
    language: Language = Depends(request_language),
):
    """Where Google sends the browser of the mobile app. The state names the user."""
    oauth_service(registry, service)
    if error or not code:
        return page(language, False)
    try:
        content = read_state(state, service)
        await finish(database, uuid.UUID(content["sub"]), service, code, state)
    except HTTPException:
        return page(language, False)
    return page(language, True)


@router.delete(
    "/services/{service}/connection",
    status_code=204,
    responses={401: {"description": "Not signed in"}, 404: {"description": "Not connected"}},
    summary="Withdraw the access and pause the workflows that use it",
)
async def disconnect(
    service: str,
    user_id: uuid.UUID = Depends(get_current_user),
    registry: Registry = Depends(get_registry),
    database: AsyncSession = Depends(get_session),
) -> None:
    oauth_service(registry, service)
    connection = await database.scalar(
        select(ServiceConnection).where(ServiceConnection.user_id == user_id, ServiceConnection.service == service)
    )
    if connection is None:
        raise HTTPException(404, "This service is not connected.")
    token = None
    for sealed in (connection.refresh_token_encrypted, connection.access_token_encrypted):
        token = token or (crypto.decrypt(sealed) if sealed else None)
    # Workflows that use the service stop now: they could not run without the access.
    using = select(WorkflowStep.workflow_id).where(WorkflowStep.service == service)
    await database.execute(
        update(Workflow).where(Workflow.owner_id == user_id, Workflow.id.in_(using)).values(enabled=False)
    )
    await database.delete(connection)
    await database.commit()
    if token:
        await google.revoke(token)
