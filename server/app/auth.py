"""Passwords and tokens.

A password is never stored: only its bcrypt hash (bcrypt adds a random salt).
A token is a JWT signed with SECRET_KEY: it says which user it belongs to,
what it is for ("login" or "confirm") and when it expires.
"""

import uuid
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt
from fastapi import HTTPException, Request

from app.config import get_settings


def hash_password(password: str) -> str:
    password_bytes = password.encode()
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(password_bytes, salt)
    return hashed_password.decode()


def check_password(password: str, stored_hash: str) -> bool:
    password_bytes = password.encode()
    stored_hash_bytes = stored_hash.encode()
    return bcrypt.checkpw(password_bytes, stored_hash_bytes)


def make_token(user_id: uuid.UUID, purpose: str, hours: int = 24) -> str:
    expires_at = datetime.now(UTC) + timedelta(hours=hours)
    token_content = {
        "sub": str(user_id),
        "purpose": purpose,
        "iat": datetime.now(UTC),
        "exp": expires_at,
    }
    secret_key = get_settings().secret_key.get_secret_value()
    return jwt.encode(token_content, secret_key, algorithm="HS256")


def read_token(token: str, purpose: str) -> uuid.UUID:
    """The user id inside a token, or 401 if it is invalid, expired or for something else."""
    secret_key = get_settings().secret_key.get_secret_value()
    try:
        token_content = jwt.decode(token, secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token.")
    if token_content["purpose"] != purpose:
        raise HTTPException(401, "Invalid or expired token.")
    return uuid.UUID(token_content["sub"])


def session_started_at(request: Request) -> datetime | None:
    """When the token of this request was issued (the start of the session), or None."""
    token = request.cookies.get("session")
    if token is None:
        header = request.headers.get("authorization", "")
        token = header.removeprefix("Bearer ") if header.startswith("Bearer ") else None
    if token is None:
        return None
    try:
        content = jwt.decode(token, get_settings().secret_key.get_secret_value(), algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    issued = content.get("iat")
    return datetime.fromtimestamp(issued, UTC) if isinstance(issued, int | float) else None


async def get_current_user(request: Request) -> uuid.UUID:
    """FastAPI dependency: the id of the signed-in user, or 401.

    The web client sends the token in the "session" cookie,
    the mobile app in the authorization_header "Authorization: Bearer <token>".
    """
    token = request.cookies.get("session")
    if token is None:
        authorization_header = request.headers.get("authorization", "")
        if authorization_header.startswith("Bearer "):
            token = authorization_header.removeprefix("Bearer ")
    if token is None:
        raise HTTPException(401, "Not signed in.")
    return read_token(token, "login")
