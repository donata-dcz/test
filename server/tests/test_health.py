from app.routers import health


def test_healthz_ok_when_database_is_up(client):
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "checks": {"database": "ok"}}


def test_healthz_503_when_database_is_down(client, monkeypatch):
    async def down() -> bool:
        return False

    monkeypatch.setattr(health, "database_is_up", down)
    response = client.get("/healthz")
    assert response.status_code == 503
    assert response.json() == {"status": "down", "checks": {"database": "down"}}
