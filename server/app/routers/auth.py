"""Local accounts: sign-up and email confirmation (web/API_CONTRACT.md)."""

import uuid
from datetime import UTC, datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import check_password, get_current_user, hash_password, make_token, read_token, session_started_at
from app.config import get_settings
from app.db import get_session
from app.i18n import request_language
from app.mail import send_confirmation
from app.models import Credential, Identity, User
from app.registry.text import Language

router = APIRouter(prefix="/auth", tags=["auth"])

# One plain address: no list of recipients, no display name, no line break.
EMAIL_PATTERN = r"^[^\s@,;:<>()\[\]\\\"]+@[^\s@,;:<>()\[\]\\\"]+\.[^\s@,;:<>()\[\]\\\"]+$"


async def hide_inputs_on_auth_routes(request: Request, validation_error: RequestValidationError):
    """422 without the "input" field on /auth routes, so a password is never sent back."""
    if not request.url.path.startswith("/auth/"):
        return await request_validation_exception_handler(request, validation_error)
    errors = []
    for fastapi_error in validation_error.errors():
        short_error = {
            "type": fastapi_error["type"],
            "loc": fastapi_error["loc"],
            "msg": fastapi_error["msg"],
        }
        errors.append(short_error)
    return JSONResponse({"detail": errors}, status_code=422)


class RegisterBody(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    email: str = Field(min_length=3, max_length=320, pattern=EMAIL_PATTERN)
    password: str

    @field_validator("password")
    @classmethod
    def strong_enough(model_class, password: str) -> str:
        has_digit = False
        has_special = False
        for character in password:
            if character.isdigit():
                has_digit = True
            elif not character.isalnum() and not character.isspace():
                has_special = True
        if len(password) < 12 or not has_digit or not has_special:
            raise ValueError("At least 12 characters, with a digit and a special character.")
        return password


class TokenBody(BaseModel):
    token: str


class ResendBody(BaseModel):
    email: str


class Preferences(BaseModel):
    language: str
    theme: str


class SessionInfo(BaseModel):
    user_agent: str
    started_at: datetime


class UserOut(BaseModel):
    """The user as the web client expects it (web/src/features/auth/types.ts)."""

    id: uuid.UUID
    username: str
    email: str
    email_confirmed_at: datetime | None
    password_changed_at: datetime | None
    oidc: dict | None
    preferences: Preferences
    session: SessionInfo


async def linked_google(database: AsyncSession, user_id: uuid.UUID) -> Identity | None:
    search = select(Identity).where(Identity.user_id == user_id, Identity.provider == "google")
    return await database.scalar(search)


BROWSERS = (("Edg/", "Edge"), ("OPR/", "Opera"), ("Firefox/", "Firefox"), ("Chrome/", "Chrome"), ("Safari/", "Safari"))
SYSTEMS = (("Android", "Android"), ("iPhone", "iOS"), ("iPad", "iOS"), ("Windows", "Windows"), ("Mac OS X", "macOS"), ("Linux", "Linux"))


def describe_agent(agent: str) -> str:
    """"Firefox, Linux" from a User-Agent header; "Unknown device" when nothing is recognised."""
    browser = next((name for mark, name in BROWSERS if mark in agent), None)
    system = next((name for mark, name in SYSTEMS if mark in agent), None)
    return ", ".join(part for part in (browser, system) if part) or "Unknown device"


def user_response(
    user: User, credential: Credential | None, identity: Identity | None = None, request: Request | None = None
) -> UserOut:
    password_changed_at = None
    if credential is not None:
        password_changed_at = credential.changed_at
    preferences = Preferences(language=user.language, theme=user.theme)
    # The device of this request, and the moment the session token was issued.
    agent = request.headers.get("user-agent", "") if request is not None else ""
    started = (session_started_at(request) if request is not None else None) or datetime.now(UTC)
    session_info = SessionInfo(user_agent=describe_agent(agent), started_at=started)
    return UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        email_confirmed_at=user.email_confirmed_at,
        password_changed_at=password_changed_at,
        oidc={"provider": identity.provider, "email": identity.email} if identity else None,
        preferences=preferences,
        session=session_info,
    )


class LoginBody(BaseModel):
    email: str
    password: str
    # not in the MVP
    remember: bool = False


class LoginOut(UserOut):
    """The user, plus the token for the mobile app (the web client uses the cookie)."""

    access_token: str
    token_type: str


class SessionOut(BaseModel):
    user: UserOut | None


def set_session_cookie(response: Response, user_id: uuid.UUID) -> str:
    """Opens a session: the login token goes in a cookie the page's JavaScript cannot read."""
    token = make_token(user_id, "login")
    response.set_cookie(
        "session",
        token,
        max_age=24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="lax",
    )
    return token


class Conflict(BaseModel):
    field: str


def mail_confirmation_link(tasks: BackgroundTasks, user: User, language: Language) -> None:
    token = make_token(user.id, "confirm")
    link = get_settings().web_url + "/verify-email#token=" + token
    tasks.add_task(send_confirmation, user.email, user.username, link, language)


@router.post("/register", status_code=202, responses={409: {"model": Conflict}})
async def register(
    new_account: RegisterBody,
    tasks: BackgroundTasks,
    language: Language = Depends(request_language),
    database: AsyncSession = Depends(get_session),
):
    email_search = select(User).where(func.lower(User.email) == new_account.email.lower())
    email_taken = await database.scalar(email_search)
    if email_taken:
        return JSONResponse({"field": "email"}, status_code=409)
    username_search = select(User).where(func.lower(User.username) == new_account.username.lower())
    name_taken = await database.scalar(username_search)
    if name_taken:
        return JSONResponse({"field": "username"}, status_code=409)

    user = User(username=new_account.username, email=new_account.email)
    database.add(user)
    await database.flush()
    password_hash = hash_password(new_account.password)
    credential = Credential(user_id=user.id, password_hash=password_hash)
    database.add(credential)
    await database.commit()

    mail_confirmation_link(tasks, user, language)


@router.post("/verify-email/resend", status_code=202)
async def resend_confirmation(
    request_body: ResendBody,
    tasks: BackgroundTasks,
    language: Language = Depends(request_language),
    database: AsyncSession = Depends(get_session),
) -> None:
    """Same answer whether the account exists or not, so it reveals nothing."""
    email_search = select(User).where(func.lower(User.email) == request_body.email.lower())
    user = await database.scalar(email_search)
    if user is not None and user.email_confirmed_at is None:
        mail_confirmation_link(tasks, user, language)


@router.post("/verify-email", response_model=UserOut, responses={401: {"description": "Invalid or expired token"}})
async def verify_email(confirmation: TokenBody, response: Response, database: AsyncSession = Depends(get_session)):
    user_id = read_token(confirmation.token, "confirm")
    user = await database.get(User, user_id)
    if user is None:
        raise HTTPException(401, "Invalid or expired token.")
    if user.email_confirmed_at is None:
        user.email_confirmed_at = datetime.now(UTC)
        await database.commit()
    credential = await database.get(Credential, user.id)
    set_session_cookie(response, user.id)
    return user_response(user, credential, await linked_google(database, user.id))


@router.post(
    "/login",
    response_model=LoginOut,
    responses={401: {"description": "Wrong email or password"}, 403: {"description": "Email not confirmed"}},
)
async def login(
    login_form: LoginBody, request: Request, response: Response, database: AsyncSession = Depends(get_session)
):
    email_search = select(User).where(func.lower(User.email) == login_form.email.lower())
    user = await database.scalar(email_search)
    if user is None:
        raise HTTPException(401, "Wrong email or password.")
    credential = await database.get(Credential, user.id)
    if credential is None:
        raise HTTPException(401, "Wrong email or password.")
    if not check_password(login_form.password, credential.password_hash):
        raise HTTPException(401, "Wrong email or password.")
    if user.email_confirmed_at is None:
        raise HTTPException(403, "Confirm your email address first.")

    token = set_session_cookie(response, user.id)
    user_out = user_response(user, credential, await linked_google(database, user.id), request)
    login_answer = user_out.model_dump()
    login_answer["access_token"] = token
    login_answer["token_type"] = "bearer"
    return login_answer


@router.post("/logout", status_code=204)
async def logout(response: Response) -> None:
    """Erases the session cookie. Works without a session too, so it can be repeated.

    The mobile app forgets its own token: a token stays valid until it expires.
    """
    response.delete_cookie("session", httponly=True, secure=True, samesite="lax")


@router.get("/session", response_model=SessionOut)
async def read_session(request: Request, database: AsyncSession = Depends(get_session)):
    """Who is signed in. Always 200: the web client calls it on every page load."""
    try:
        user_id = await get_current_user(request)
    except HTTPException:
        return {"user": None}
    user = await database.get(User, user_id)
    if user is None:
        return {"user": None}
    credential = await database.get(Credential, user.id)
    return {"user": user_response(user, credential, await linked_google(database, user.id), request)}
