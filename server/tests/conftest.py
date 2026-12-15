import os

# Tests run against an in-memory SQLite database: no PostgreSQL needed.
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"

# Never send a real email from the tests, even with a filled server/.env.
os.environ["SMTP_USER"] = ""
os.environ["SMTP_PASSWORD"] = ""

# The scheduler needs PostgreSQL: its tests start their own.
os.environ["SCHEDULER_ENABLED"] = "false"

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def anyio_backend():
    return "asyncio"
