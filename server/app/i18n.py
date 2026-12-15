from fastapi import Request

from app.registry.text import LANGUAGES, Language

DEFAULT_LANGUAGE: Language = "fr"


def request_language(request: Request) -> Language:
    """The first supported language of Accept-Language (`en-US,en;q=0.9` gives `en`)."""
    for part in request.headers.get("accept-language", "").split(","):
        tag = part.split(";")[0].strip().lower()[:2]
        if tag in LANGUAGES:
            return tag  # type: ignore[return-value]
    return DEFAULT_LANGUAGE
