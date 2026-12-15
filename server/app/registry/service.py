from dataclasses import dataclass
from typing import Literal

from app.registry.nodes import ActionNode, ReactionNode
from app.registry.text import Text


@dataclass(frozen=True)
class Service:
    """A connector: one platform and the Actions and REActions it offers."""

    name: str
    title: Text
    description: Text
    auth: Literal["oauth2", "none"]
    actions: tuple[ActionNode, ...] = ()
    reactions: tuple[ReactionNode, ...] = ()
    # Who the user signs in with, for `oauth2` services ("GitHub", "Google").
    provider: str | None = None
