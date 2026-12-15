from datetime import UTC, datetime

import httpx
import pytest

from app.connectors.rss import NewItem, NewItemMatching, NewJsonItem, parse_items, parse_json_items
from app.registry import NodeContext, NodeError, public_http


def rss(*items: str, encoding: str = "UTF-8") -> bytes:
    body = "".join(f"<item>{item}</item>" for item in items)
    return f'<?xml version="1.0" encoding="{encoding}"?><rss version="2.0"><channel><title>Blog</title>{body}</channel></rss>'.encode(
        encoding.lower()
    )


ARTICLE = (
    "<title>Second</title><link>https://blog.example/2</link><guid>urn:2</guid>"
    "<pubDate>Mon, 14 Dec 2026 09:00:00 GMT</pubDate><description>Deux</description>"
)

ATOM = b"""<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Blog</title>
<entry><title>Atom post</title><link href="https://blog.example/atom"/><id>tag:blog,1</id>
<updated>2026-12-14T10:30:00Z</updated><summary>Hello</summary></entry></feed>"""


def test_parses_rss2():
    [item] = parse_items(rss(ARTICLE))
    assert (item.title, item.link, item.summary, item.published_at) == (
        "Second",
        "https://blog.example/2",
        "Deux",
        "2026-12-14T09:00:00Z",
    )


def test_parses_atom():
    [item] = parse_items(ATOM)
    assert (item.title, item.link, item.summary, item.published_at) == (
        "Atom post",
        "https://blog.example/atom",
        "Hello",
        "2026-12-14T10:30:00Z",
    )


def test_keeps_the_order_of_the_feed():
    items = parse_items(rss("<title>A</title><guid>a</guid>", "<title>B</title><guid>b</guid>"))
    assert [item.title for item in items] == ["A", "B"]


def test_key_is_a_sha256_of_the_guid():
    first = parse_items(rss("<title>A</title><guid>urn:1</guid>"))[0]
    renamed = parse_items(rss("<title>A, edited</title><guid>urn:1</guid>"))[0]
    assert len(first.key) == 64
    assert first.key == renamed.key


def test_key_falls_back_to_title_and_date():
    feed = rss("<title>No id</title><pubDate>Mon, 14 Dec 2026 09:00:00 GMT</pubDate>")
    assert parse_items(feed)[0].key == parse_items(feed)[0].key
    other = rss("<title>Other</title><pubDate>Mon, 14 Dec 2026 09:00:00 GMT</pubDate>")
    assert parse_items(feed)[0].key != parse_items(other)[0].key


def test_summary_is_plain_text():
    [item] = parse_items(rss("<title>A</title><description><![CDATA[<p>Bonjour <script>x()</script>&amp;   bienvenue</p>]]></description>"))
    assert item.summary == "Bonjour & bienvenue"


def test_drops_links_that_are_not_http():
    [item] = parse_items(rss("<title>A</title><link>javascript:alert(1)</link>"))
    assert item.link == ""


def test_relative_links_are_completed_with_the_feed_address():
    [item] = parse_items(rss("<title>A</title><link>/posts/1</link>"), base_url="https://blog.example/feed/rss")
    assert item.link == "https://blog.example/posts/1"


def test_missing_values_are_empty():
    [item] = parse_items(rss("<title>A</title>"))
    assert (item.link, item.summary, item.published_at) == ("", "", "")


def test_does_not_resolve_external_entities():
    feed = (
        b'<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY secret SYSTEM "file:///etc/passwd">]>'
        b'<rss version="2.0"><channel><item><title>A &secret;</title><guid>a</guid></item></channel></rss>'
    )
    titles = [item.title for item in parse_items(feed)]
    assert not any("root" in title for title in titles)


def test_parses_latin1_feed():
    [item] = parse_items(rss("<title>Été</title>", encoding="ISO-8859-1"))
    assert item.title == "Été"


def test_truncates_long_texts():
    [item] = parse_items(rss(f"<title>{'a' * 500}</title><description>{'b' * 2000}</description>"))
    assert len(item.title) == 300 and item.title.endswith("…")
    assert len(item.summary) == 1000


def test_rejects_a_page_that_is_not_a_feed():
    with pytest.raises(NodeError) as error:
        parse_items(b"<html><body>Not found</body></html>")
    assert error.value.retryable is False


# Actions


def entry(number: int, title: str = "") -> str:
    return f"<title>{title or f'Article {number}'}</title><link>https://blog.example/{number}</link><guid>urn:{number}</guid>"


def newest_first(*numbers: int) -> bytes:
    return rss(*(entry(number) for number in sorted(numbers, reverse=True)))


def context(handler) -> NodeContext:
    return NodeContext(now=datetime(2026, 12, 14, tzinfo=UTC), http=httpx.AsyncClient(transport=httpx.MockTransport(handler)))


def serving(content: bytes, status: int = 200, headers: dict[str, str] | None = None):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(status, content=content, headers=headers or {})

    return handler


FEED = {"feed_url": "https://blog.example/rss"}


@pytest.fixture(autouse=True)
def public_dns(monkeypatch):
    async def resolve(host: str) -> list[str]:
        return ["93.184.215.14"]

    monkeypatch.setattr(public_http, "resolve_host", resolve)


async def seen_cursor(*numbers: int) -> dict:
    return (await NewItem().poll(context(serving(newest_first(*numbers))), FEED, {})).cursor


@pytest.mark.anyio
async def test_first_poll_does_not_replay_the_past():
    result = await NewItem().poll(context(serving(newest_first(1, 2))), FEED, {})
    assert result.events == []
    assert len(result.cursor["seen"]) == 2


@pytest.mark.anyio
async def test_emits_new_items_oldest_first():
    cursor = await seen_cursor(1, 2)
    result = await NewItem().poll(context(serving(newest_first(1, 2, 3, 4))), FEED, cursor)
    assert [event.outputs["title"] for event in result.events] == ["Article 3", "Article 4"]
    assert result.events[0].outputs == {"item_id": result.events[0].key, "title": "Article 3", "link": "https://blog.example/3"}


@pytest.mark.anyio
async def test_relative_link_uses_the_address_after_redirects():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/rss":
            return httpx.Response(301, headers={"Location": "https://news.example/feed"})
        return httpx.Response(200, content=rss("<title>A</title><link>/a</link><guid>a</guid>", "<title>B</title><guid>b</guid>"))

    cursor = {"seen": ["unknown"]}
    result = await NewItem().poll(context(handler), FEED, cursor)
    assert [event.outputs.get("link") for event in result.events] == [None, "https://news.example/a"]


@pytest.mark.anyio
async def test_summary_falls_back_on_link_then_on_a_plain_label():
    cursor = await seen_cursor(1)
    feed = rss("<link>https://blog.example/3</link><guid>urn:3</guid>", "<guid>urn:2</guid>", entry(1))
    result = await NewItem().poll(context(serving(feed)), FEED, cursor)
    assert [(event.summary.fr, event.summary.en) for event in result.events] == [
        ("Nouvel article", "New article"),
        ("Nouvel article : https://blog.example/3", "New article: https://blog.example/3"),
    ]


@pytest.mark.anyio
async def test_same_item_is_not_emitted_twice():
    cursor = await seen_cursor(1)
    first = await NewItem().poll(context(serving(newest_first(1, 2))), FEED, cursor)
    again = await NewItem().poll(context(serving(newest_first(1, 2))), FEED, first.cursor)
    assert len(first.events) == 1 and again.events == []


@pytest.mark.anyio
async def test_not_modified_keeps_the_cursor():
    first = await NewItem().poll(context(serving(newest_first(1), headers={"ETag": '"v1"'})), FEED, {})
    sent = {}

    def handler(request: httpx.Request) -> httpx.Response:
        sent["etag"] = request.headers.get("If-None-Match")
        return httpx.Response(304)

    result = await NewItem().poll(context(handler), FEED, first.cursor)
    assert (result.events, result.cursor, sent["etag"]) == ([], first.cursor, '"v1"')


@pytest.mark.anyio
async def test_poll_caps_events_per_poll():
    cursor = await seen_cursor(1)
    result = await NewItem().poll(context(serving(newest_first(*range(1, 52)))), FEED, cursor)
    titles = [event.outputs["title"] for event in result.events]
    assert len(titles) == 20 and titles[0] == "Article 32" and titles[-1] == "Article 51"


@pytest.mark.anyio
async def test_long_unchanged_feed_emits_nothing():
    feed = newest_first(*range(1, 251))
    cursor = (await NewItem().poll(context(serving(feed)), FEED, {})).cursor
    result = await NewItem().poll(context(serving(feed)), FEED, cursor)
    assert result.events == []


@pytest.mark.anyio
async def test_item_listed_twice_is_emitted_once():
    cursor = await seen_cursor(1)
    result = await NewItem().poll(context(serving(rss(entry(2), entry(2), entry(1)))), FEED, cursor)
    assert [event.outputs["title"] for event in result.events] == ["Article 2"]


@pytest.mark.anyio
async def test_keyword_matches_title_or_summary_ignoring_case_and_accents():
    cursor = await seen_cursor(1)
    feed = rss(entry(3, "Faille de SÉCURITÉ"), entry(2, "Nouveautés"), entry(1))
    result = await NewItemMatching().poll(context(serving(feed)), {**FEED, "keyword": "securite"}, cursor)
    assert [event.outputs["title"] for event in result.events] == ["Faille de SÉCURITÉ"]


@pytest.mark.anyio
@pytest.mark.parametrize("status, retryable", [(429, True), (503, True), (404, False), (410, False)])
async def test_http_errors(status, retryable):
    with pytest.raises(NodeError) as error:
        await NewItem().poll(context(serving(b"", status=status)), FEED, {})
    assert error.value.retryable is retryable


@pytest.mark.anyio
@pytest.mark.parametrize(
    "headers, retryable",
    [({"X-RateLimit-Remaining": "0"}, True), ({"Retry-After": "60"}, True), ({}, False)],
)
async def test_forbidden_is_retryable_only_when_rate_limited(headers, retryable):
    with pytest.raises(NodeError) as error:
        await NewItem().poll(context(serving(b"", status=403, headers=headers)), FEED, {})
    assert error.value.retryable is retryable


@pytest.mark.parametrize(
    "feed, valid",
    [
        ("https://example.com/rss", True),
        ("ftp://example.com/rss", False),
        ("http://localhost/rss", False),
        ("https://example.com:8443/rss", False),
        ("{{ trigger.link }}", False),
    ],
)
def test_feed_validation(feed, valid):
    assert (NewItem().validate({"feed_url": feed}) == []) is valid


def test_keyword_is_required_and_short():
    assert [error.code for error in NewItemMatching().validate(FEED)] == ["V-PARAM-REQUIRED"]
    assert [error.code for error in NewItemMatching().validate({**FEED, "keyword": "x" * 101})] == ["V-LIMIT"]
    assert NewItemMatching().validate({**FEED, "keyword": "sécurité"}) == []


# JSON API

API = {"url": "https://api.example/articles", "items_path": "data.items", "id_field": "id"}


def api(*ids: int) -> bytes:
    items = ",".join(f'{{"id": {number}, "name": "Élément {number}"}}' for number in sorted(ids, reverse=True))
    return f'{{"data": {{"items": [{items}]}}}}'.encode()


def test_parse_json_items_follows_the_path():
    assert parse_json_items(api(1, 2), "data.items", "id") == [
        ("2", '{"id":2,"name":"Élément 2"}'),
        ("1", '{"id":1,"name":"Élément 1"}'),
    ]


def test_parse_json_items_reads_a_list_at_the_root():
    assert parse_json_items(b'[{"slug": "a"}]', "", "slug") == [("a", '{"slug":"a"}')]


@pytest.mark.parametrize(
    "content, path, problem",
    [
        (b"<html></html>", "", "not JSON"),
        (b'{"data": {}}', "data.items", "no 'data.items'"),
        (b'{"data": {"items": {}}}', "data.items", "not a list"),
        (b'[{"name": "x"}]', "", "no 'id'"),
        (b'[{"id": true}]', "", "no 'id'"),
        (b"[" * 100_000 + b"]" * 100_000, "", "not JSON"),
    ],
)
def test_parse_json_items_rejects_unexpected_documents(content, path, problem):
    with pytest.raises(NodeError) as error:
        parse_json_items(content, path, "id")
    assert problem in str(error.value) and error.value.retryable is False


@pytest.mark.anyio
async def test_json_item_emits_new_elements_oldest_first():
    cursor = (await NewJsonItem().poll(context(serving(api(1))), API, {})).cursor
    result = await NewJsonItem().poll(context(serving(api(1, 2, 3))), API, cursor)
    assert [event.outputs for event in result.events] == [
        {"item_id": "2", "item": '{"id":2,"name":"Élément 2"}'},
        {"item_id": "3", "item": '{"id":3,"name":"Élément 3"}'},
    ]
    assert (result.events[0].summary.fr, result.events[0].summary.en) == ("Nouvel élément : 2", "New item: 2")


@pytest.mark.anyio
async def test_json_item_first_poll_does_not_replay_the_past():
    result = await NewJsonItem().poll(context(serving(api(1, 2))), API, {})
    assert result.events == [] and len(result.cursor["seen"]) == 2


def test_json_item_validation():
    assert NewJsonItem().validate({"url": "https://api.example/items", "id_field": "id"}) == []
    assert [error.code for error in NewJsonItem().validate({"url": "http://10.0.0.1/items", "id_field": "id"})] == ["V-PARAM-URL"]
    assert [error.code for error in NewJsonItem().validate({"url": "https://api.example/items"})] == ["V-PARAM-REQUIRED"]
