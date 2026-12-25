"""Sign in with Google, and link or unlink a Google account (web/API_CONTRACT.md).

The browser is sent to Google and comes back to /auth/oidc/google/callback. The
state, the PKCE verifier and (when linking) the user travel in a short-lived
signed cookie, so the server keeps nothing between the two requests.

Account takeover: a Google account never takes over an existing local account
just because the email is the same. Only an identity already linked to the
account (or one the signed-in owner links on purpose) can sign in to it.
"""

import hashlib
import re
import secrets
import time
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import urlencode

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app import google
from app.auth import check_password, get_current_user
from app.config import get_settings
from app.db import get_session
from app.models import Credential, Identity, User
from app.i18n import request_language
from app.auth import make_token
from app.routers.auth import LoginOut, UserOut, linked_google, set_session_cookie, user_response
from app.routers.oauth import page

router = APIRouter(prefix="/auth/oidc/google", tags=["auth"])

FLOW_COOKIE = "oidc_flow"
FLOW_MINUTES = 10
HANDOFF_SECONDS = 300

# The mobile app cannot read the session cookie of its browser. It sends the
# hash of a secret it keeps (`handoff`); once Google confirmed the person, the
# server remembers "this hash is this user" for a few minutes, and the app
# collects its token by giving the secret back. In memory on purpose: a restart
# only means starting the sign-in again.
_handoffs: dict[str, tuple[uuid.UUID, float]] = {}


def callback_url() -> str:
    return get_settings().api_url.rstrip("/") + "/auth/oidc/google/callback"


def to_web(path: str, **query: str) -> RedirectResponse:
    url = get_settings().web_url.rstrip("/") + path
    if query:
        url += "?" + urlencode(query)
    return RedirectResponse(url, status_code=303)


def failure(reason: str, linking: bool, mobile_language: str | None = None):
    """Back to the page the person came from, with an error the page can show."""
    if mobile_language:
        return page(mobile_language, False)
    response = to_web("/settings" if linking else "/login", error="oidc", reason=reason)
    response.delete_cookie(FLOW_COOKIE, httponly=True, secure=True, samesite="lax")
    return response


def make_flow(state: str, verifier: str, link_user: uuid.UUID | None, handoff: str = "") -> str:
    content = {
        "state": state,
        "verifier": verifier,
        "link_user": str(link_user) if link_user else None,
        "handoff": handoff,
        "exp": datetime.now(UTC) + timedelta(minutes=FLOW_MINUTES),
    }
    return jwt.encode(content, get_settings().secret_key.get_secret_value(), algorithm="HS256")


def read_flow(token: str | None) -> dict | None:
    if not token:
        return None
    try:
        return jwt.decode(token, get_settings().secret_key.get_secret_value(), algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


async def unique_username(database: AsyncSession, email: str, name: str) -> str:
    base = re.sub(r"[^\w.-]", "", email.split("@")[0])[:50] or re.sub(r"[^\w.-]", "", name)[:50] or "user"
    candidate = base
    while await database.scalar(select(User.id).where(func.lower(User.username) == candidate.lower())):
        candidate = f"{base}{secrets.randbelow(10_000)}"
    return candidate


@router.get("/login", status_code=307)
async def login(request: Request, link: bool = False, handoff: str = ""):
    """Full navigation: redirects to Google. With `link=1` and a session, links the account.

    `handoff` (mobile): the SHA-256 of a secret the app keeps, in hexadecimal.
    """
    if handoff and not re.fullmatch(r"[0-9a-f]{64}", handoff):
        return failure("state", False)
    if not google.is_configured():
        return failure("not_configured", link)
    link_user = None
    if link:
        try:
            link_user = await get_current_user(request)
        except HTTPException:
            return failure("not_signed_in", True)
    state = secrets.token_urlsafe(32)
    verifier = google.new_verifier()
    url = google.authorization_url(
        redirect_uri=callback_url(), scopes=google.LOGIN_SCOPES, state=state, verifier=verifier
    )
    response = RedirectResponse(url, status_code=307)
    response.set_cookie(
        FLOW_COOKIE,
        make_flow(state, verifier, link_user, handoff),
        max_age=FLOW_MINUTES * 60,
        httponly=True,
        secure=True,
        samesite="lax",  # sent back on the top-level navigation from Google
    )
    return response


@router.get("/callback")
async def callback(
    request: Request,
    code: str = "",
    state: str = "",
    error: str = "",
    database: AsyncSession = Depends(get_session),
):
    flow = read_flow(request.cookies.get(FLOW_COOKIE))
    linking = bool(flow and flow["link_user"])
    handoff = flow.get("handoff", "") if flow else ""
    # A mobile sign-in ends on a page that asks to go back to the app.
    mobile = request_language(request) if handoff else None
    if flow is None:
        return failure("expired", False)
    if error or not code:
        return failure("denied", linking, mobile)
    if not secrets.compare_digest(state, flow["state"]):
        return failure("state", linking, mobile)

    try:
        tokens = await google.exchange_code(code, redirect_uri=callback_url(), verifier=flow["verifier"])
        profile = await google.fetch_profile(tokens.access_token)
    except google.GoogleError:
        return failure("google", linking, mobile)
    if not profile.email_verified or not profile.email:
        # An unverified email proves nothing: it could belong to somebody else.
        return failure("email_not_verified", linking, mobile)

    identity = await database.scalar(
        select(Identity).where(Identity.provider == "google", Identity.subject == profile.subject)
    )

    if linking:
        user_id = uuid.UUID(flow["link_user"])
        user = await database.get(User, user_id)
        if user is None:
            return failure("not_signed_in", True)
        if identity is not None and identity.user_id != user_id:
            return failure("already_linked", True)
        if identity is None:
            if await linked_google(database, user_id):
                return failure("already_linked", True)
            database.add(Identity(user_id=user_id, provider="google", subject=profile.subject, email=profile.email))
            try:
                await database.commit()
            except IntegrityError:
                await database.rollback()
                return failure("already_linked", True)
        response = to_web("/settings", linked="google")
        response.delete_cookie(FLOW_COOKIE, httponly=True, secure=True, samesite="lax")
        return response

    if identity is not None:
        user = await database.get(User, identity.user_id)
    else:
        taken = await database.scalar(select(User.id).where(func.lower(User.email) == profile.email.lower()))
        if taken:
            # Same email, never linked: do not hand the account to whoever controls this Google account.
            return failure("email_in_use", False, mobile)
        user = User(
            username=await unique_username(database, profile.email, profile.name),
            email=profile.email,
            email_confirmed_at=datetime.now(UTC),  # Google verified it
        )
        database.add(user)
        await database.flush()
        database.add(Identity(user_id=user.id, provider="google", subject=profile.subject, email=profile.email))
        try:
            await database.commit()
        except IntegrityError:
            await database.rollback()
            return failure("email_in_use", False, mobile)

    if handoff:
        now = time.monotonic()
        for key in [key for key, (_, until) in _handoffs.items() if until < now]:
            del _handoffs[key]
        _handoffs[handoff] = (user.id, now + HANDOFF_SECONDS)
        mobile_done = page(mobile, True)
        mobile_done.delete_cookie(FLOW_COOKIE, httponly=True, secure=True, samesite="lax")
        return mobile_done

    response = to_web("/workflows")
    set_session_cookie(response, user.id)
    response.delete_cookie(FLOW_COOKIE, httponly=True, secure=True, samesite="lax")
    return response


class UnlinkBody(BaseModel):
    password: str


@router.delete(
    "",
    response_model=UserOut,
    responses={
        403: {"description": "Wrong password"},
        404: {"description": "No Google account linked"},
        409: {"description": "Google is the only way to sign in"},
    },
)
async def unlink(
    body: UnlinkBody,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    user = await database.get(User, user_id)
    if user is None:
        raise HTTPException(401, "Not signed in.")
    credential = await database.get(Credential, user_id)
    if credential is None:
        # Unlinking would lock the person out.
        raise HTTPException(409, "Set a password before unlinking Google.")
    if not check_password(body.password, credential.password_hash):
        raise HTTPException(403, "Wrong password.")
    identity = await linked_google(database, user_id)
    if identity is None:
        raise HTTPException(404, "No Google account is linked.")
    await database.delete(identity)
    await database.commit()
    return user_response(user, credential, None)


class HandoffBody(BaseModel):
    secret: str


@router.post(
    "/handoff",
    response_model=LoginOut,
    responses={404: {"description": "Nobody signed in with this secret (yet)"}},
)
async def handoff(body: HandoffBody, database: AsyncSession = Depends(get_session)):
    """The mobile app collects the session of a Google sign-in done in its browser. Works once."""
    key = hashlib.sha256(body.secret.encode()).hexdigest()
    entry = _handoffs.pop(key, None)
    if entry is None or entry[1] < time.monotonic():
        raise HTTPException(404, "Not signed in yet.")
    user = await database.get(User, entry[0])
    if user is None:
        raise HTTPException(404, "Not signed in yet.")
    credential = await database.get(Credential, user.id)
    answer = user_response(user, credential, await linked_google(database, user.id)).model_dump()
    answer["access_token"] = make_token(user.id, "login")
    answer["token_type"] = "bearer"
    return answer
