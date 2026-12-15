import asyncio

from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import inspect
from sqlalchemy.ext.asyncio import create_async_engine

import app.models  # noqa: F401
from app.db import Base
from tests.postgres import TEST_DATABASE_URL, alembic_config, downgrade, needs_postgres, upgrade, wipe

pytestmark = needs_postgres

TABLES = {
    "users",
    "credentials",
    "identities",
    "service_connections",
    "workflows",
    "workflow_steps",
    "hook_states",
    "hook_events",
    "executions",
    "execution_steps",
}


# Synchronous tests: Alembic runs its own event loop (migrations/env.py).
def inspect_db(read):
    async def run():
        engine = create_async_engine(TEST_DATABASE_URL)
        async with engine.connect() as connection:
            result = await connection.run_sync(read)
        await engine.dispose()
        return result

    return asyncio.run(run())


def empty_then_upgrade():
    asyncio.run(wipe())
    upgrade()


def tables(connection):
    return set(inspect(connection).get_table_names()) - {"alembic_version"}


def current_revision(connection):
    return MigrationContext.configure(connection).get_current_revision()


def test_migrations_apply_on_empty_database_and_rerun():
    empty_then_upgrade()
    assert inspect_db(tables) == TABLES

    upgrade()  # second run: nothing to do, no error
    head = ScriptDirectory.from_config(alembic_config()).get_current_head()
    assert inspect_db(current_revision) == head


def test_downgrade_to_empty_then_upgrade_again():
    empty_then_upgrade()
    downgrade("base")
    assert inspect_db(tables) == set()
    upgrade()
    assert inspect_db(tables) == TABLES


def test_models_and_migrations_describe_the_same_schema():
    empty_then_upgrade()

    def diff(connection):
        return compare_metadata(MigrationContext.configure(connection), Base.metadata)

    assert inspect_db(diff) == []


def test_dedup_and_history_indexes_exist():
    empty_then_upgrade()

    def indexes(connection):
        found = inspect(connection)
        names = {index["name"] for table in TABLES for index in found.get_indexes(table)}
        names |= {
            constraint["name"]
            for table in TABLES
            for constraint in found.get_unique_constraints(table)
        }
        return names

    assert {
        "uq_hook_events_workflow_id_event_key",
        "ix_executions_owner_id_created_at",
        "ix_executions_owner_id_status_created_at",
        "ix_executions_workflow_id_created_at",
        "ix_executions_created_at",
        "ix_executions_pending",
        "ix_hook_states_next_check_at",
        "ix_workflow_steps_trigger_service_name",
    } <= inspect_db(indexes)
