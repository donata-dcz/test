"""Fetch a URL chosen by a user without reaching a private network (SSRF).

Connectors that download a user-supplied URL (an RSS feed, later an HTTP
endpoint) go through `fetch_public`, never through `context.http` directly.

Every destination, including each redirect, must use http or https on the
default port and resolve only to public addresses. The host is resolved here
and again by httpx when it connects: a DNS server that answers differently
the second time (DNS rebinding) could still reach a private address. This
residual risk is accepted; the server runs in a container on its own network.
"""

import asyncio
import ipaddress
import socket
from dataclasses import dataclass

import httpx

from app.registry.nodes import NodeError

MAX_BYTES = 1_048_576
TIMEOUT_SECONDS = 10.0
MAX_REDIRECTS = 3
USER_AGENT = "AREA/1.0"

ALLOWED_PORTS = {None, 80, 443}
REDIRECT_STATUSES = {301, 302, 303, 307, 308}


@dataclass(frozen=True)
class PublicResponse:
    status: int
    headers: httpx.Headers
    content: bytes
    url: str


def public_url_error(url: str) -> str | None:
    """Static check, run when a workflow is saved: None, or why the URL is refused.

    Codes: "scheme", "host", "credentials", "port", "private".
    """
    try:
        parsed = httpx.URL(url)
    except httpx.InvalidURL:
        return "host"
    if parsed.scheme not in ("http", "https"):
        return "scheme"
    if not parsed.host:
        return "host"
    if parsed.userinfo:
        return "credentials"
    if parsed.port not in ALLOWED_PORTS:
        return "port"
    if _is_local_name(parsed.host) or _is_private_literal(parsed.host):
        return "private"
    return None


async def resolve_host(host: str) -> list[str]:
    """Every address the host name resolves to."""
    infos = await asyncio.get_running_loop().getaddrinfo(host, None, type=socket.SOCK_STREAM)
    return [str(info[4][0]) for info in infos]


async def fetch_public(
    http: httpx.AsyncClient,
    url: str,
    *,
    headers: dict[str, str] | None = None,
    max_bytes: int = MAX_BYTES,
) -> PublicResponse:
    """GET a public URL, following up to MAX_REDIRECTS redirects, each checked.

    Any final status is returned as is (304, 404, 500...): the caller decides.
    Raises NodeError: retryable for network and DNS failures, not retryable
    for a refused destination, too many redirects or a body over max_bytes.
    """
    request_headers = {"User-Agent": USER_AGENT, **(headers or {})}
    for _ in range(MAX_REDIRECTS + 1):
        await _check_destination(url)
        response = await _get(http, url, request_headers, max_bytes)
        if response.status not in REDIRECT_STATUSES:
            return response
        url = _redirect_target(response)
    raise NodeError("Too many redirects")


def _is_local_name(host: str) -> bool:
    return host == "localhost" or host.endswith(".localhost")


def _is_private_literal(host: str) -> bool:
    try:
        return not ipaddress.ip_address(host).is_global
    except ValueError:
        return False


async def _check_destination(url: str) -> None:
    code = public_url_error(url)
    if code:
        raise NodeError(f"Refused URL ({code})")
    try:
        addresses = await resolve_host(httpx.URL(url).host)
    except OSError as error:
        raise NodeError(f"Cannot resolve host: {error}", retryable=True) from error
    if not addresses or not all(ipaddress.ip_address(address).is_global for address in addresses):
        raise NodeError("Refused URL (private)")


async def _get(http: httpx.AsyncClient, url: str, headers: dict[str, str], max_bytes: int) -> PublicResponse:
    try:
        async with http.stream("GET", url, headers=headers, follow_redirects=False, timeout=TIMEOUT_SECONDS) as response:
            content = await _read_capped(response, max_bytes)
            return PublicResponse(response.status_code, response.headers, content, url)
    except httpx.TransportError as error:
        raise NodeError(f"Network error: {error}", retryable=True) from error


async def _read_capped(response: httpx.Response, max_bytes: int) -> bytes:
    chunks: list[bytes] = []
    size = 0
    async for chunk in response.aiter_bytes():
        size += len(chunk)
        if size > max_bytes:
            raise NodeError("Response too large")
        chunks.append(chunk)
    return b"".join(chunks)


def _redirect_target(response: PublicResponse) -> str:
    location = response.headers.get("Location")
    if not location:
        raise NodeError("Redirect without a Location header")
    return str(httpx.URL(response.url).join(location))
