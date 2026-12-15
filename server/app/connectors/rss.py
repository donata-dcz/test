"""RSS and HTTP: start a workflow for each new item of a public feed or JSON API.

Every Action follows the same three steps, one function each:
1. download the document safely (`fetch_public`, conditional on the last ETag),
2. read it into events, one per item (`parse_items` for RSS and Atom,
   `parse_json_items` for JSON),
3. keep the events not seen at the previous poll (`_poll`).
"""

import hashlib
import html
import io
import json
import re
import time
import unicodedata
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any
from urllib.parse import urljoin, urlsplit

import feedparser
import httpx

from app.registry import (
    ActionNode,
    Event,
    Field,
    NodeContext,
    NodeError,
    Output,
    ParamError,
    PollResult,
    PublicResponse,
    Service,
    Text,
    fetch_public,
    public_url_error,
)

TITLE_LIMIT = 300
SUMMARY_LIMIT = 1000
KEYWORD_LIMIT = 100
LABEL_LIMIT = 100
MAX_EVENTS_PER_POLL = 20
MAX_SEEN = 200

TAG = re.compile(r"<[^>]*>")
SPACES = re.compile(r"\s+")

FEED_URL = Field(
    name="feed_url",
    label=Text(fr="Adresse du flux", en="Feed address"),
    placeholder=Text(fr="https://exemple.fr/rss", en="https://example.com/rss"),
)
KEYWORD = Field(
    name="keyword",
    label=Text(fr="Mot-clé", en="Keyword"),
    placeholder=Text(fr="sécurité", en="security"),
)
API_URL = Field(
    name="url",
    label=Text(fr="Adresse de l'API", en="API address"),
    placeholder=Text(fr="https://api.exemple.fr/articles", en="https://api.example.com/articles"),
)
ITEMS_PATH = Field(
    name="items_path",
    label=Text(fr="Chemin de la liste (vide : la réponse entière)", en="List path (empty: the whole response)"),
    required=False,
    placeholder=Text(fr="data.items", en="data.items"),
)
ID_FIELD = Field(
    name="id_field",
    label=Text(fr="Champ identifiant", en="Id field"),
    placeholder=Text(fr="id", en="id"),
)
ITEM_ID = Output("item_id", Text(fr="Identifiant de l'élément", en="Item id"))
ARTICLE_OUTPUTS = (
    ITEM_ID,
    Output("title", Text(fr="Titre de l'article", en="Article title")),
    Output("link", Text(fr="Lien de l'article", en="Article link")),
    Output("summary", Text(fr="Résumé, en texte brut", en="Summary, plain text")),
    Output("published_at", Text(fr="Date de publication (ISO 8601, UTC)", en="Publication date (ISO 8601, UTC)")),
)
JSON_OUTPUTS = (
    ITEM_ID,
    Output("item", Text(fr="L'élément, en JSON", en="The item, as JSON")),
)
URL_ERRORS = {
    "scheme": Text(fr="Utilisez une adresse complète en http ou https.", en="Use a full http or https address."),
    "host": Text(fr="Cette adresse est incomplète.", en="This address is incomplete."),
    "credentials": Text(fr="L'adresse ne doit pas contenir d'identifiants.", en="The address must not contain credentials."),
    "port": Text(fr="Seuls les ports 80 et 443 sont acceptés.", en="Only ports 80 and 443 are accepted."),
    "private": Text(fr="Cette adresse n'est pas publique.", en="This address is not public."),
}


# Reading an RSS or Atom feed


@dataclass(frozen=True)
class Item:
    """One article, with plain-text values. An empty string means absent."""

    key: str
    title: str
    link: str
    summary: str
    published_at: str


def parse_items(content: bytes, base_url: str = "") -> list[Item]:
    """The articles of a downloaded feed, in the order of the feed.

    base_url is the address the feed came from: it completes relative links.

    feedparser gets a stream, never a string: given a string that looks like
    a URL or a path, it would download or open it itself.
    """
    feed = feedparser.parse(io.BytesIO(content))
    if not feed.version and not feed.entries:
        raise NodeError("Not an RSS or Atom feed")
    return [_item(entry, base_url) for entry in feed.entries]


def _item(entry: feedparser.FeedParserDict, base_url: str) -> Item:
    title = entry.get("title", "")
    published_at = _iso_date(entry.get("published_parsed") or entry.get("updated_parsed"))
    identity = entry.get("id") or entry.get("link") or f"{title}|{published_at}"
    return Item(
        key=_hash(identity),
        title=_plain_text(title, TITLE_LIMIT),
        link=_http_link(entry.get("link", ""), "" if entry.get("guidislink") else base_url),
        summary=_plain_text(entry.get("summary", ""), SUMMARY_LIMIT),
        published_at=published_at,
    )


def _plain_text(value: str, limit: int) -> str:
    text = SPACES.sub(" ", html.unescape(TAG.sub(" ", value))).strip()
    return text if len(text) <= limit else text[: limit - 1] + "…"


def _http_link(link: str, base_url: str) -> str:
    """An absolute http(s) link, or "". A link feedparser took from the guid
    is never completed: a guid such as "12345" is not an address."""
    if not link:
        return ""
    absolute = urljoin(base_url, link)
    return absolute if urlsplit(absolute).scheme in ("http", "https") else ""


def _iso_date(parsed: time.struct_time | None) -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", parsed) if parsed else ""


def _article_events(response: PublicResponse) -> list[Event]:
    return [_article_event(item) for item in parse_items(response.content, response.url)]


def _article_event(item: Item) -> Event:
    values = {
        "item_id": item.key,
        "title": item.title,
        "link": item.link,
        "summary": item.summary,
        "published_at": item.published_at,
    }
    label = item.title or item.link
    return Event(
        key=item.key,
        outputs={name: value for name, value in values.items() if value},
        summary=Text(fr=f"Nouvel article : {label}", en=f"New article: {label}")
        if label
        else Text(fr="Nouvel article", en="New article"),
    )


# Reading a JSON API


def parse_json_items(content: bytes, items_path: str, id_field: str) -> list[tuple[str, str]]:
    """(id, the element as compact JSON) for each element of the list found
    at items_path, a dotted path such as "data.items" ("" for the whole document)."""
    try:
        data = json.loads(content)
    except (ValueError, RecursionError) as error:
        raise NodeError("The response is not JSON") from error
    for key in items_path.split(".") if items_path else []:
        if not isinstance(data, dict) or key not in data:
            raise NodeError(f"The response has no {items_path!r}")
        data = data[key]
    if not isinstance(data, list):
        raise NodeError(f"{items_path or 'The response'} is not a list")
    return [_json_item(element, id_field) for element in data]


def _json_item(element: Any, id_field: str) -> tuple[str, str]:
    value = element.get(id_field) if isinstance(element, dict) else None
    if isinstance(value, bool) or not isinstance(value, (str, int)):
        raise NodeError(f"An item has no {id_field!r} (text or whole number)")
    return str(value), json.dumps(element, ensure_ascii=False, separators=(",", ":"))


def _json_event(item_id: str, item: str) -> Event:
    label = item_id[:LABEL_LIMIT]
    return Event(
        key=_hash(item_id),
        outputs={"item_id": item_id, "item": item},
        summary=Text(fr=f"Nouvel élément : {label}", en=f"New item: {label}"),
    )


# Polling, shared by every Action


async def _poll(
    context: NodeContext,
    url: str,
    cursor: dict[str, Any],
    read: Callable[[PublicResponse], list[Event]],
    accept: Callable[[Event], bool] = lambda event: True,
) -> PollResult:
    """New events since the last poll that `accept` keeps, oldest first.

    Feeds and APIs list their newest items first: only the first MAX_SEEN are
    watched, and when more than MAX_EVENTS_PER_POLL are new, the newest are kept.
    """
    response = await fetch_public(context.http, url, headers=_conditional_headers(cursor))
    if response.status == 304:
        return PollResult(events=[], cursor=cursor)
    _raise_for_status(response.status, response.headers)
    events = _watched(read(response))
    next_cursor = _cursor_after(events, response.headers)
    if "seen" not in cursor:
        return PollResult(events=[], cursor=next_cursor)
    seen = set(cursor["seen"])
    fresh = [event for event in events if event.key not in seen and accept(event)][:MAX_EVENTS_PER_POLL]
    return PollResult(events=list(reversed(fresh)), cursor=next_cursor)


def _watched(events: list[Event]) -> list[Event]:
    """The first MAX_SEEN events, each key once: the cursor remembers exactly these."""
    watched: list[Event] = []
    keys: set[str] = set()
    for event in events:
        if event.key not in keys and len(watched) < MAX_SEEN:
            keys.add(event.key)
            watched.append(event)
    return watched


def _conditional_headers(cursor: dict[str, Any]) -> dict[str, str]:
    headers = {}
    if cursor.get("etag"):
        headers["If-None-Match"] = cursor["etag"]
    if cursor.get("last_modified"):
        headers["If-Modified-Since"] = cursor["last_modified"]
    return headers


def _raise_for_status(status: int, headers: httpx.Headers) -> None:
    """Retryable when the server is down or asks to wait. Some APIs, such as
    GitHub, signal a rate limit with a 403 rather than a 429."""
    rate_limited = headers.get("X-RateLimit-Remaining") == "0" or "Retry-After" in headers
    if status == 429 or status >= 500 or (status == 403 and rate_limited):
        raise NodeError(f"The server returned {status}", retryable=True)
    if status >= 300:
        raise NodeError(f"The server returned {status}")


def _cursor_after(events: list[Event], headers: httpx.Headers) -> dict[str, Any]:
    return {
        "seen": [event.key for event in events],
        "etag": headers.get("ETag", ""),
        "last_modified": headers.get("Last-Modified", ""),
    }


def _hash(identity: str) -> str:
    return hashlib.sha256(identity.encode()).hexdigest()


def _fold(text: str) -> str:
    """Lower case without accents, so that "securite" finds "SÉCURITÉ"."""
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(char for char in decomposed if not unicodedata.combining(char)).casefold()


def _check_url(params: dict[str, str], field_name: str) -> list[ParamError]:
    code = public_url_error(params[field_name])
    return [ParamError(field_name, "V-PARAM-URL", URL_ERRORS[code])] if code else []


# Actions


class NewItem(ActionNode):
    name = "new_item"
    description = Text(fr="Nouvel article publié", en="New article published")
    fields = (FEED_URL,)
    outputs = ARTICLE_OUTPUTS

    def check(self, params: dict[str, str]) -> list[ParamError]:
        return _check_url(params, "feed_url")

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        return await _poll(context, params["feed_url"], cursor, _article_events)


class NewItemMatching(ActionNode):
    name = "new_item_matching"
    description = Text(fr="Nouvel article contenant un mot-clé", en="New article containing a keyword")
    fields = (FEED_URL, KEYWORD)
    outputs = ARTICLE_OUTPUTS

    def check(self, params: dict[str, str]) -> list[ParamError]:
        errors = _check_url(params, "feed_url")
        if len(params["keyword"]) > KEYWORD_LIMIT:
            errors.append(ParamError("keyword", "V-LIMIT", Text(fr="100 caractères au plus.", en="100 characters at most.")))
        return errors

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        keyword = _fold(params["keyword"].strip())

        def mentions_keyword(event: Event) -> bool:
            text = f"{event.outputs.get('title', '')} {event.outputs.get('summary', '')}"
            return keyword in _fold(text)

        return await _poll(context, params["feed_url"], cursor, _article_events, mentions_keyword)


class NewJsonItem(ActionNode):
    name = "new_json_item"
    description = Text(fr="Nouvel élément dans une API JSON", en="New item in a JSON API")
    fields = (API_URL, ITEMS_PATH, ID_FIELD)
    outputs = JSON_OUTPUTS

    def check(self, params: dict[str, str]) -> list[ParamError]:
        return _check_url(params, "url")

    async def poll(self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]) -> PollResult:
        items_path = params.get("items_path", "").strip()
        id_field = params["id_field"].strip()

        def read(response: PublicResponse) -> list[Event]:
            return [_json_event(item_id, item) for item_id, item in parse_json_items(response.content, items_path, id_field)]

        return await _poll(context, params["url"], cursor, read)


SERVICE = Service(
    name="rss",
    title=Text(fr="RSS et HTTP", en="RSS and HTTP"),
    description=Text(
        fr="Surveille un flux RSS ou une API JSON publique et déclenche un workflow à chaque nouvel élément.",
        en="Watches a public RSS feed or JSON API and triggers a workflow for each new item.",
    ),
    auth="none",
    actions=(NewItem(), NewItemMatching(), NewJsonItem()),
)
