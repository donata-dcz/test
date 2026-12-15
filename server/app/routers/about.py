import time

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel

from app.i18n import request_language
from app.registry import Language, Registry
from app.registry.catalog import CatalogService, build_catalog
from app.routers.dependencies import get_registry

router = APIRouter(tags=["catalogue"])


class AboutClient(BaseModel):
    host: str


class AboutServer(BaseModel):
    current_time: int
    services: list[CatalogService]


class AboutResponse(BaseModel):
    client: AboutClient
    server: AboutServer


@router.get(
    "/about.json",
    response_model=AboutResponse,
    response_model_exclude_none=True,
    summary="Subject's about.json, generated from the registry",
)
async def about(
    request: Request,
    registry: Registry = Depends(get_registry),
    language: Language = Depends(request_language),
) -> AboutResponse:
    host = request.client.host if request.client else "unknown"
    return AboutResponse(
        client=AboutClient(host=host),
        server=AboutServer(current_time=int(time.time()), services=build_catalog(registry, language)),
    )
