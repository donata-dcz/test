from dataclasses import dataclass
from typing import Literal

Language = Literal["fr", "en"]
LANGUAGES: tuple[Language, ...] = ("fr", "en")


@dataclass(frozen=True)
class Text:
    """A text shown to users, in every language the clients support."""

    fr: str
    en: str

    def get(self, language: Language) -> str:
        return self.fr if language == "fr" else self.en
