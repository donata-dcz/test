from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_ping_returns_exact_body():
    response = client.get("/ping")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_openapi_exposes_ping():
    spec = client.get("/openapi.json").json()
    assert "/ping" in spec["paths"]
