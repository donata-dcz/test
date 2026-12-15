"""The interface every Action and REAction implements.

A connector describes each node (fields it takes, keys it publishes) and
implements two things the engine calls:

- validation, when a workflow is saved: `validate(params)`;
- execution, when a workflow runs: `poll(...)` for an Action,
  `execute(...)` for a REAction.

The engine only knows this interface. It never imports a connector.
See docs/developer/Connectors.md.
"""

import re
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, ClassVar, Literal

import httpx

from app.registry.text import Language, Text

FieldType = Literal["text", "textarea", "number", "select"]

# {{ step_id.key }}, as defined in docs/developer/WorkflowModel.md.
REFERENCE = re.compile(r"\{\{\s*([A-Za-z_]\w*)\.([A-Za-z_]\w*)\s*\}\}")
MAX_PARAM_LENGTH = 10_000


@dataclass(frozen=True)
class Option:
    value: str
    label: Text


@dataclass(frozen=True)
class Field:
    """A parameter the user fills in the builder."""

    name: str
    label: Text
    type: FieldType = "text"
    required: bool = True
    placeholder: Text | None = None
    options: tuple[Option, ...] = ()
    # The value gives access to something (a webhook URL, a key): clients mask
    # it, and it must never be logged, returned in clear or stored unencrypted.
    secret: bool = False


@dataclass(frozen=True)
class Output:
    """A key the node publishes, referenced as {{ step_id.name }}."""

    name: str
    description: Text


@dataclass(frozen=True)
class ParamError:
    """A broken rule on one parameter, reported in the 422 of a save."""

    field: str
    code: str
    message: Text


@dataclass(frozen=True)
class NodeContext:
    """What the engine gives a node at run time."""

    now: datetime
    http: httpx.AsyncClient
    language: Language = "fr"
    # The owner's token for the service, for `oauth2` services only.
    access_token: str | None = None


@dataclass(frozen=True)
class Event:
    """One occurrence of an Action.

    `key` identifies the occurrence for de-duplication (hook_events.event_key):
    the same occurrence must always produce the same key.
    """

    key: str
    outputs: dict[str, str]
    summary: Text


@dataclass(frozen=True)
class PollResult:
    events: list[Event]
    # Stored in hook_states.cursor and given back at the next poll.
    cursor: dict[str, Any] = field(default_factory=dict)


class NodeError(Exception):
    """A failure of a node at run time.

    `retryable` tells the engine whether trying again later may succeed
    (rate limit, provider down) or not (wrong parameters, revoked access).
    """

    def __init__(self, message: str, *, retryable: bool = False) -> None:
        super().__init__(message)
        self.retryable = retryable


def has_reference(value: str) -> bool:
    return REFERENCE.search(value) is not None


def only_references(value: str) -> bool:
    return has_reference(value) and not REFERENCE.sub("", value).strip()


class Node(ABC):
    """What Actions and REActions have in common: a description and validation."""

    name: ClassVar[str]
    description: ClassVar[Text]
    fields: ClassVar[tuple[Field, ...]] = ()
    outputs: ClassVar[tuple[Output, ...]] = ()

    def validate(self, params: dict[str, str]) -> list[ParamError]:
        """Rules checked when a workflow is saved. Do not override: extend `check`."""
        errors = validate_fields(self.fields, params)
        if not errors:
            errors = self.check(params)
        return errors

    def check(self, params: dict[str, str]) -> list[ParamError]:
        """Rules specific to this node, run once the common rules pass."""
        return []


class ActionNode(Node):
    """An event that starts a workflow, detected by polling."""

    # Seconds between two polls. The POLL_INTERVALS setting can change it.
    poll_interval: ClassVar[int] = 300

    @abstractmethod
    async def poll(
        self, context: NodeContext, params: dict[str, str], cursor: dict[str, Any]
    ) -> PollResult:
        """Return the occurrences since `cursor`, and the new cursor.

        The first poll of a workflow (empty cursor) must not replay the past:
        it returns no event and a cursor that marks "now".
        """


class ReactionNode(Node):
    """An operation a workflow runs."""

    @abstractmethod
    async def execute(self, context: NodeContext, params: dict[str, str]) -> dict[str, str]:
        """Run with parameters whose references are already replaced.

        Return a value for every declared output. Raise NodeError on failure.
        """


def _error(field_name: str, code: str, fr: str, en: str) -> ParamError:
    return ParamError(field_name, code, Text(fr=fr, en=en))


def validate_fields(fields: tuple[Field, ...], params: dict[str, str]) -> list[ParamError]:
    """The rules V-PARAM-* and V-LIMIT of docs/developer/WorkflowModel.md."""
    errors: list[ParamError] = []
    declared = {item.name: item for item in fields}
    for name in params:
        if name not in declared:
            errors.append(
                _error(name, "V-PARAM-UNKNOWN", "Ce paramètre n'existe pas.", "This parameter does not exist.")
            )
    for item in fields:
        value = params.get(item.name, "")
        if len(value) > MAX_PARAM_LENGTH:
            errors.append(_error(item.name, "V-LIMIT", "Texte trop long.", "Text too long."))
        elif not value.strip():
            if item.required:
                errors.append(
                    _error(item.name, "V-PARAM-REQUIRED", "Ce champ est obligatoire.", "This field is required.")
                )
        elif item.type == "number" and not (only_references(value) or _is_number(value)):
            errors.append(
                _error(item.name, "V-PARAM-NUMBER", "Indiquez un nombre.", "Enter a number.")
            )
        elif item.type == "select" and value not in {option.value for option in item.options}:
            errors.append(
                _error(item.name, "V-PARAM-SELECT", "Choisissez une valeur de la liste.", "Choose a value from the list.")
            )
    return errors


def _is_number(value: str) -> bool:
    try:
        float(value)
    except ValueError:
        return False
    return True
