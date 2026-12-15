import httpx
import pytest

from app.registry import NodeError, fetch_public, public_url_error
from app.registry import public_http

pytestmark = pytest.mark.anyio

PUBLIC_IP = "93.184.215.14"


def client(handler) -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def resolving_to(*addresses: str):
    async def resolve(host: str) -> list[str]:
        return list(addresses)

    return resolve


@pytest.fixture(autouse=True)
def public_dns(monkeypatch):
    monkeypatch.setattr(public_http, "resolve_host", resolving_to(PUBLIC_IP))


@pytest.mark.parametrize(
    "url, code",
    [
        ("https://example.com/feed.xml", None),
        ("http://example.com:80/rss", None),
        ("ftp://example.com/feed", "scheme"),
        ("https:///feed", "host"),
        ("https://user:pass@example.com/feed", "credentials"),
        ("https://example.com:8443/feed", "port"),
        ("http://127.0.0.1/feed", "private"),
        ("http://[::1]/feed", "private"),
        ("http://10.0.0.5/feed", "private"),
        ("http://169.254.169.254/latest", "private"),
        ("http://localhost/feed", "private"),
    ],
)
def test_public_url_error(url, code):
    assert public_url_error(url) == code


async def test_returns_status_headers_and_body():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["agent"] = request.headers["User-Agent"]
        return httpx.Response(200, headers={"ETag": '"v1"'}, content=b"<rss/>")

    response = await fetch_public(client(handler), "https://example.com/feed")
    assert (response.status, response.content, response.headers["ETag"]) == (200, b"<rss/>", '"v1"')
    assert seen["agent"] == "AREA/1.0"


async def test_refuses_a_name_that_resolves_to_a_private_address(monkeypatch):
    monkeypatch.setattr(public_http, "resolve_host", resolving_to(PUBLIC_IP, "192.168.1.10"))
    with pytest.raises(NodeError) as error:
        await fetch_public(client(lambda request: httpx.Response(200)), "https://intranet.example.com/feed")
    assert error.value.retryable is False


async def test_rechecks_every_redirect():
    requested = []

    def handler(request: httpx.Request) -> httpx.Response:
        requested.append(str(request.url))
        return httpx.Response(302, headers={"Location": "http://127.0.0.1/admin"})

    with pytest.raises(NodeError) as error:
        await fetch_public(client(handler), "https://example.com/feed")
    assert error.value.retryable is False
    assert requested == ["https://example.com/feed"]


async def test_follows_a_relative_redirect():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/old":
            return httpx.Response(301, headers={"Location": "/new"})
        return httpx.Response(200, content=b"ok")

    response = await fetch_public(client(handler), "https://example.com/old")
    assert (response.url, response.content) == ("https://example.com/new", b"ok")


async def test_stops_after_three_redirects():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(302, headers={"Location": "https://example.com/loop"})

    with pytest.raises(NodeError) as error:
        await fetch_public(client(handler), "https://example.com/loop")
    assert error.value.retryable is False


async def test_refuses_a_body_over_max_bytes():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=b"x" * 11)

    with pytest.raises(NodeError) as error:
        await fetch_public(client(handler), "https://example.com/feed", max_bytes=10)
    assert error.value.retryable is False


async def test_network_failures_are_retryable():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("too slow", request=request)

    with pytest.raises(NodeError) as error:
        await fetch_public(client(handler), "https://example.com/feed")
    assert error.value.retryable is True


async def test_dns_failures_are_retryable(monkeypatch):
    async def failing(host: str) -> list[str]:
        raise OSError("Name or service not known")

    monkeypatch.setattr(public_http, "resolve_host", failing)
    with pytest.raises(NodeError) as error:
        await fetch_public(client(lambda request: httpx.Response(200)), "https://example.com/feed")
    assert error.value.retryable is True
