"""Google OAuth2 / OpenID Connect: the calls the server makes to Google.

Two uses share it: signing in with a Google account (scopes openid, email,
profile) and connecting the Google service (Gmail scopes, with offline access
so a refresh token is issued). Both use the authorization code flow with PKCE.
"""

import base64
import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from urllib.parse import urlencode

import httpx

from app.config import get_settings

AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
REVOKE_URL = "https://oauth2.googleapis.com/revoke"

LOGIN_SCOPES = ("openid", "email", "profile")
# The smallest scopes that cover the Google Actions and REActions.
GMAIL_READ = "https://www.googleapis.com/auth/gmail.readonly"
GMAIL_SEND = "https://www.googleapis.com/auth/gmail.send"
SERVICE_SCOPES = ("openid", "email", GMAIL_READ, GMAIL_SEND)

# What each scope allows, shown to the user in the list of accesses.
SCOPE_DESCRIPTIONS = {
    "openid": {"fr": "Savoir que c'est bien vous", "en": "Know that this is you"},
    "email": {"fr": "Voir votre adresse email", "en": "See your email address"},
    "https://www.googleapis.com/auth/userinfo.email": {
        "fr": "Voir votre adresse email",
        "en": "See your email address",
    },
    GMAIL_READ: {"fr": "Lire vos emails", "en": "Read your emails"},
    GMAIL_SEND: {"fr": "Envoyer des emails à votre place", "en": "Send emails for you"},
}


class GoogleError(Exception):
    """Google refused, or could not be reached. `retryable`: trying later may work."""

    def __init__(self, message: str, *, retryable: bool = False, revoked: bool = False) -> None:
        super().__init__(message)
        self.retryable = retryable
        # The refresh token no longer works: the user must connect again.
        self.revoked = revoked


def is_configured() -> bool:
    settings = get_settings()
    return bool(settings.google_client_id and settings.google_client_secret.get_secret_value())


def new_client() -> httpx.AsyncClient:
    """The HTTP client for Google. A function, so that tests can replace it."""
    return httpx.AsyncClient(timeout=10)


def new_verifier() -> str:
    return secrets.token_urlsafe(48)


def challenge_of(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode()).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def authorization_url(*, redirect_uri: str, scopes: tuple[str, ...], state: str, verifier: str,
                      offline: bool = False) -> str:
    query = {
        "client_id": get_settings().google_client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": " ".join(scopes),
        "state": state,
        "code_challenge": challenge_of(verifier),
        "code_challenge_method": "S256",
    }
    if offline:
        # `offline` + `consent`: Google issues a refresh token every time.
        query["access_type"] = "offline"
        query["prompt"] = "consent"
        query["include_granted_scopes"] = "false"
    else:
        query["prompt"] = "select_account"
    return AUTHORIZATION_URL + "?" + urlencode(query)


async def _post_token(data: dict[str, str]) -> dict:
    settings = get_settings()
    data = {
        "client_id": settings.google_client_id,
        "client_secret": settings.google_client_secret.get_secret_value(),
        **data,
    }
    try:
        async with new_client() as http:
            response = await http.post(TOKEN_URL, data=data)
    except httpx.HTTPError as error:
        raise GoogleError(f"Google could not be reached: {type(error).__name__}.", retryable=True) from error
    if response.status_code >= 500 or response.status_code == 429:
        raise GoogleError(f"Google answered {response.status_code}.", retryable=True)
    if not response.is_success:
        # `invalid_grant`: code already used, or refresh token revoked or expired.
        error = response.json().get("error", "") if response.headers.get("content-type", "").startswith(
            "application/json"
        ) else ""
        raise GoogleError(f"Google refused ({error or response.status_code}).", revoked=error == "invalid_grant")
    return response.json()


class Tokens:
    def __init__(self, body: dict) -> None:
        self.access_token: str = body["access_token"]
        self.refresh_token: str | None = body.get("refresh_token")
        self.scopes: list[str] = body.get("scope", "").split()
        self.expires_at = datetime.now(UTC) + timedelta(seconds=int(body.get("expires_in", 3600)))


async def exchange_code(code: str, *, redirect_uri: str, verifier: str) -> Tokens:
    body = await _post_token(
        {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": redirect_uri,
            "code_verifier": verifier,
        }
    )
    return Tokens(body)


async def refresh(refresh_token: str) -> Tokens:
    body = await _post_token({"grant_type": "refresh_token", "refresh_token": refresh_token})
    tokens = Tokens(body)
    tokens.refresh_token = tokens.refresh_token or refresh_token  # Google rarely sends a new one
    return tokens


class Profile:
    def __init__(self, body: dict) -> None:
        self.subject: str = str(body["sub"])
        self.email: str = body.get("email", "")
        self.email_verified: bool = body.get("email_verified") in (True, "true")
        self.name: str = body.get("name", "")


async def fetch_profile(access_token: str) -> Profile:
    try:
        async with new_client() as http:
            response = await http.get(USERINFO_URL, headers={"Authorization": f"Bearer {access_token}"})
    except httpx.HTTPError as error:
        raise GoogleError(f"Google could not be reached: {type(error).__name__}.", retryable=True) from error
    if not response.is_success:
        raise GoogleError(f"Google refused the profile ({response.status_code}).")
    body = response.json()
    if "sub" not in body:
        raise GoogleError("Google sent no identifier.")
    return Profile(body)


async def revoke(token: str) -> None:
    """Best effort: the access is also forgotten here if Google does not answer."""
    try:
        async with new_client() as http:
            await http.post(REVOKE_URL, data={"token": token})
    except httpx.HTTPError:
        pass
