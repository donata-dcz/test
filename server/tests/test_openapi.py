def test_openapi_documents_every_route(client):
    paths = client.get("/openapi.json").json()["paths"]
    assert {"/healthz", "/about.json"} <= set(paths)
    assert "503" in paths["/healthz"]["get"]["responses"]


def test_swagger_ui_is_served(client):
    assert client.get("/docs").status_code == 200
