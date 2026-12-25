import asyncio
import uuid

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.models import ServiceConnection, User, Workflow
from app.models.workflow import steps_from_definition
from app.routers.connections import connections_of as list_connections
from tests.postgres import TEST_DATABASE_URL, needs_postgres, upgrade, wipe


def test_connections_need_to_be_signed_in(client):
    assert client.get("/services/connections").status_code == 401


@pytest.fixture
def migrated():
    asyncio.run(wipe())
    upgrade()


@needs_postgres
@pytest.mark.anyio
async def test_a_user_sees_only_their_connections_and_never_a_token(migrated):
    engine = create_async_engine(TEST_DATABASE_URL)
    async with AsyncSession(engine, expire_on_commit=False) as db:
        mine, other, newcomer = (User(username=name, email=f"{name}@example.com") for name in ("a", "b", "c"))
        db.add_all([mine, other, newcomer])
        await db.flush()
        for user in (mine, other):
            db.add(
                ServiceConnection(
                    user_id=user.id, service="github", account=user.username,
                    access_token_encrypted=b"token-bytes", scopes=["repo"],
                )
            )
            workflow = Workflow(owner_id=user.id, name=f"Of {user.username}", description="")
            workflow.steps = steps_from_definition(
                {
                    "trigger": {"id": "trigger", "service": "github", "name": "new_star"},
                    "reactions": [{"id": "node_2", "service": "github", "name": "open_issue"}],
                }
            )
            db.add(workflow)
        await db.commit()

        [connection] = await list_connections(mine.id, db)
        assert (connection.service, connection.status, connection.account) == ("github", "connected", "a")
        assert [link.name for link in connection.workflows] == ["Of a"]  # once, though two steps use it
        assert "token-bytes" not in connection.model_dump_json()
        assert await list_connections(newcomer.id, db) == []
        assert await list_connections(uuid.uuid4(), db) == []
    await engine.dispose()
