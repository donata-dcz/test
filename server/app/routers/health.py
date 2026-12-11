from typing import Literal

from fastapi import APIRouter, Response, status
from pydantic import BaseModel

from app.db import database_is_up

router = APIRouter(tags=["health"])

CheckState = Literal["ok", "down"]


class HealthResponse(BaseModel):
    status: CheckState
    checks: dict[str, CheckState]


@router.get(
    "/healthz",
    response_model=HealthResponse,
    responses={503: {"model": HealthResponse, "description": "A dependency is down"}},
)
async def healthz(response: Response) -> HealthResponse:
    checks: dict[str, CheckState] = {
        "database": "ok" if await database_is_up() else "down",
    }
    healthy = all(state == "ok" for state in checks.values())
    if not healthy:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthResponse(status="ok" if healthy else "down", checks=checks)
