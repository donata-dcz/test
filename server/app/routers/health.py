import asyncio
from collections.abc import Awaitable
from typing import Literal

from fastapi import APIRouter, Request, Response, status
from pydantic import BaseModel

from app.config import get_settings
from app.db import database_is_up
from app.mail import smtp_configured, smtp_is_up

router = APIRouter(tags=["health"])

TIMEOUT = 3.0  # seconds each check has to answer

CheckState = Literal["ok", "down", "disabled"]


class HealthResponse(BaseModel):
    status: Literal["ok", "down"]
    checks: dict[str, CheckState]


@router.get(
    "/healthz",
    response_model=HealthResponse,
    responses={503: {"model": HealthResponse, "description": "A dependency is down"}},
)
async def healthz(request: Request, response: Response) -> HealthResponse:
    """One state per dependency. "disabled": turned off by the settings, not a failure."""
    background = request.app.state.background
    database, smtp = await asyncio.gather(_database(), _smtp())
    checks: dict[str, CheckState] = {
        "database": database,
        "scheduler": _task(background.get("scheduler")),
        "runner": _task(background.get("runner")),
        "smtp": smtp,
    }
    healthy = "down" not in checks.values()
    if not healthy:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthResponse(status="ok" if healthy else "down", checks=checks)


class VersionResponse(BaseModel):
    version: str
    commit: str


@router.get("/version", response_model=VersionResponse, summary="Version and commit of the running server")
async def version() -> VersionResponse:
    """Matches the running product with a release (the release notes name the commit)."""
    settings = get_settings()
    return VersionResponse(version=settings.app_version, commit=settings.app_commit)


async def _database() -> CheckState:
    return "ok" if await _within(database_is_up()) else "down"


async def _smtp() -> CheckState:
    if not smtp_configured():
        return "disabled"
    return "ok" if await _within(smtp_is_up()) else "down"


def _task(task: asyncio.Task | None) -> CheckState:
    """The scheduler and the runner loop until the server stops: a finished one has crashed."""
    if task is None:
        return "disabled"
    return "down" if task.done() else "ok"


async def _within(check: Awaitable[bool]) -> bool:
    """A dependency that does not answer in time is down: the probe never hangs."""
    try:
        async with asyncio.timeout(TIMEOUT):
            return await check
    except TimeoutError:
        return False
