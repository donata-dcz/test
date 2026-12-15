from fastapi import APIRouter, Depends

from app.i18n import request_language
from app.registry import Language, Registry
from app.registry.catalog import CatalogService, build_catalog
from app.routers.dependencies import get_registry

router = APIRouter(tags=["catalogue"])


@router.get(
    "/services",
    response_model=list[CatalogService],
    response_model_exclude_none=True,
    summary="Services, Actions and REActions offered by the server",
)
async def list_services(
    registry: Registry = Depends(get_registry),
    language: Language = Depends(request_language),
) -> list[CatalogService]:
    return build_catalog(registry, language)
