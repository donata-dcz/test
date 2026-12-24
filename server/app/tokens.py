"""The access token of a connected service, ready to use.

A workflow runs without the owner being there: the engine asks for the token
just before it calls the service. If it is about to expire, it is refreshed
here, and the new one is stored. If the refresh is refused (access withdrawn
at Google, password changed...), the connection becomes `expired`: the web and
mobile clients show "reconnect", and the workflow fails with a clear message
instead of retrying for ever.
"""

import uuid
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app import crypto, google
from app.models import ServiceConnection
from app.registry import NodeError, Registry

# Refresh a little before the end, so a call never starts with a token about to die.
MARGIN = timedelta(minutes=2)


async def token_for(
    sessions: async_sessionmaker[AsyncSession],
    registry: Registry,
    user_id: uuid.UUID,
    service_name: str,
    now: datetime,
) -> str | None:
    """None for a service that needs no account. A NodeError when the access is missing or lost."""
    service = registry.service(service_name)
    if service is None or service.auth != "oauth2":
        return None
    failure: NodeError | None = None
    token: str | None = None
    async with sessions.begin() as database:
        connection = await database.scalar(
            select(ServiceConnection)
            .where(ServiceConnection.user_id == user_id, ServiceConnection.service == service_name)
            .with_for_update()
        )
        if connection is None:
            return _raise(f"{service.provider} is not connected: connect the account first.")
        if connection.status != "connected":
            return _raise(f"The access to {service.provider} expired: connect the account again.")
        access = crypto.decrypt(connection.access_token_encrypted)
        still_valid = connection.token_expires_at is None or connection.token_expires_at - now > MARGIN
        if access and still_valid:
            return access
        refresh_token = crypto.decrypt(connection.refresh_token_encrypted) if connection.refresh_token_encrypted else None
        if refresh_token is None:
            failure = _expire(connection, now, service.provider)
        else:
            try:
                tokens = await google.refresh(refresh_token)
            except google.GoogleError as error:
                if error.revoked:
                    failure = _expire(connection, now, service.provider)
                else:
                    failure = NodeError(str(error), retryable=error.retryable)
            else:
                connection.access_token_encrypted = crypto.encrypt(tokens.access_token)
                connection.refresh_token_encrypted = crypto.encrypt(tokens.refresh_token or refresh_token)
                connection.token_expires_at = tokens.expires_at
                connection.token_refreshed_at = now
                token = tokens.access_token
    # Raised after the transaction ends: raising inside would cancel the `expired` mark.
    if failure:
        raise failure
    return token


def _expire(connection: ServiceConnection, now: datetime, provider: str | None) -> NodeError:
    connection.status = "expired"
    connection.expired_at = now
    return NodeError(f"The access to {provider} expired: connect the account again.")


def _raise(message: str):
    raise NodeError(message)
