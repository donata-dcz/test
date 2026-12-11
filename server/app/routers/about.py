import time

from fastapi import APIRouter, Request
from pydantic import BaseModel

router = APIRouter(tags=["about"])


class Component(BaseModel):
    name: str
    description: str


class Service(BaseModel):
    name: str
    actions: list[Component]
    reactions: list[Component]


class AboutClient(BaseModel):
    host: str


class AboutServer(BaseModel):
    current_time: int
    services: list[Service]


class AboutResponse(BaseModel):
    client: AboutClient
    server: AboutServer


# Filled as connectors are implemented.
SERVICES: list[Service] = []


@router.get("/about.json", response_model=AboutResponse)
async def about(request: Request) -> AboutResponse:
    host = request.client.host if request.client else "unknown"
    return AboutResponse(
        client=AboutClient(host=host),
        server=AboutServer(current_time=int(time.time()), services=SERVICES),
    )
