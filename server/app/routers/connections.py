"""The services a user connected with an account (web/API_CONTRACT.md)."""

import uuid
from collections import defaultdict
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user
from app import google
from app.db import get_session
from app.i18n import request_language
from app.models import ServiceConnection, Workflow, WorkflowStep
from app.registry.text import Language

router = APIRouter(tags=["connections"])

# Where the person can see and withdraw the access from the provider's side.
MANAGE_URLS = {"google": "https://myaccount.google.com/permissions"}


class WorkflowLink(BaseModel):
    id: uuid.UUID
    name: str


class Scope(BaseModel):
    scope: str
    description: str


class ConnectionOut(BaseModel):
    """Never contains a token, even encrypted."""

    service: str
    status: Literal["connected", "expired"]
    account: str
    connected_at: datetime
    expired_at: datetime | None
    workflows: list[WorkflowLink]
    scopes: list[Scope]
    denied: list[str]
    token_refreshed_at: datetime | None
    manage_url: str | None


@router.get(
    "/services/connections",
    response_model=list[ConnectionOut],
    responses={401: {"description": "Not signed in"}},
    summary="Services connected by the signed-in user",
)
async def list_connections(
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
    language: Language = Depends(request_language),
) -> list[ConnectionOut]:
    return await connections_of(user_id, database, language)


async def connections_of(user_id: uuid.UUID, database: AsyncSession, language: Language = "fr") -> list[ConnectionOut]:
    """Services that need no account (timer, RSS, Discord webhook) are never listed."""
    connections_search = (
        select(ServiceConnection).where(ServiceConnection.user_id == user_id).order_by(ServiceConnection.service)
    )
    connections = (await database.scalars(connections_search)).all()
    if not connections:
        return []

    links_search = (
        select(WorkflowStep.service, Workflow.id, Workflow.name)
        .join(Workflow, Workflow.id == WorkflowStep.workflow_id)
        .where(Workflow.owner_id == user_id, WorkflowStep.service.is_not(None))
        .distinct()
        .order_by(Workflow.name)
    )
    workflows_by_service = defaultdict(list)
    for service, workflow_id, name in await database.execute(links_search):
        workflows_by_service[service].append(WorkflowLink(id=workflow_id, name=name))

    return [
        ConnectionOut(
            service=connection.service,
            status=connection.status,
            account=connection.account,
            connected_at=connection.connected_at,
            expired_at=connection.expired_at,
            workflows=workflows_by_service[connection.service],
            scopes=[
                Scope(scope=scope, description=google.SCOPE_DESCRIPTIONS.get(scope, {}).get(language, scope))
                for scope in connection.scopes
            ],
            denied=connection.denied,
            token_refreshed_at=connection.token_refreshed_at,
            manage_url=MANAGE_URLS.get(connection.service),
        )
        for connection in connections
    ]
