import time

from app.connectors import build_registry


def test_about_follows_subject_format(client):
    before = int(time.time())
    body = client.get("/about.json").json()
    assert set(body) == {"client", "server"}
    assert isinstance(body["client"]["host"], str)
    assert before <= body["server"]["current_time"] <= int(time.time())
    for service in body["server"]["services"]:
        assert {"name", "actions", "reactions"} <= set(service)
        for item in service["actions"] + service["reactions"]:
            assert isinstance(item["name"], str) and isinstance(item["description"], str)


def test_about_and_services_list_exactly_the_registry(client):
    registry = build_registry()
    expected = {
        service.name: (
            [node.name for node in service.actions],
            [node.name for node in service.reactions],
        )
        for service in registry.services()
    }
    for services in (client.get("/about.json").json()["server"]["services"], client.get("/services").json()):
        listed = {
            item["name"]: ([a["name"] for a in item["actions"]], [r["name"] for r in item["reactions"]])
            for item in services
        }
        assert listed == expected


def test_catalogue_comes_with_fields_and_outputs(client):
    timer = next(item for item in client.get("/services").json() if item["name"] == "timer")
    assert [action["name"] for action in timer["actions"]] == ["interval_elapsed", "date_reached"]
    interval = timer["actions"][0]
    minutes = next(item for item in interval["fields"] if item["name"] == "every_minutes")
    assert minutes["type"] == "number" and minutes["required"] is True
    assert [output["name"] for output in interval["outputs"]] == ["fired_at"]
    date = timer["actions"][1]
    assert [field["name"] for field in date["fields"]] == ["datetime", "timezone"]
    assert "provider" not in timer  # no null noise for services without an account


def test_catalogue_lists_the_rss_service(client):
    rss = next(item for item in client.get("/services", headers={"Accept-Language": "fr"}).json() if item["name"] == "rss")
    assert (rss["title"], rss["auth"]) == ("RSS et HTTP", "none")
    assert [action["name"] for action in rss["actions"]] == ["new_item", "new_item_matching", "new_json_item"]
    assert [field["name"] for field in rss["actions"][1]["fields"]] == ["feed_url", "keyword"]
    assert [output["name"] for output in rss["actions"][0]["outputs"]] == ["item_id", "title", "link", "summary", "published_at"]
    json_item = rss["actions"][2]
    assert [(field["name"], field["required"]) for field in json_item["fields"]] == [("url", True), ("items_path", False), ("id_field", True)]
    assert [output["name"] for output in json_item["outputs"]] == ["item_id", "item"]


def test_catalogue_follows_accept_language(client):
    def timer_title(language):
        services = client.get("/services", headers={"Accept-Language": language}).json()
        return next(item["title"] for item in services if item["name"] == "timer")

    assert timer_title("en-US,en;q=0.9") == "Timer"
    assert timer_title("fr") == "Minuteur"
    assert timer_title("de") == "Minuteur"  # unsupported: default language


def test_a_new_registry_entry_appears_without_touching_routes(client):
    from app.registry import Registry, ReactionNode, Service, Text

    class Echo(ReactionNode):
        name = "echo"
        description = Text(fr="Écho", en="Echo")

        async def execute(self, context, params):
            return {}

    registry = Registry()
    registry.register(Service(name="echo", title=Echo.description, description=Echo.description, auth="none", reactions=(Echo(),)))
    saved, client.app.state.registry = client.app.state.registry, registry
    try:
        assert [item["name"] for item in client.get("/services").json()] == ["echo"]
    finally:
        client.app.state.registry = saved
