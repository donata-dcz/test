import re

from app.registry.nodes import ActionNode, Node, ReactionNode
from app.registry.service import Service

NAME = re.compile(r"^[a-z][a-z0-9_]{0,63}$")


class RegistryError(Exception):
    """A connector declaration is wrong. Raised at start-up, so it never ships."""


class Registry:
    """The services, Actions and REActions the server offers.

    Filled once at start-up from a static list (app/connectors), then frozen.
    It is the only source of the catalogue: /about.json, GET /services and
    workflow validation all read it.
    """

    def __init__(self) -> None:
        self._services: dict[str, Service] = {}
        self._frozen = False

    def register(self, service: Service) -> None:
        if self._frozen:
            raise RegistryError("The registry is frozen: register services at start-up.")
        if service.name in self._services:
            raise RegistryError(f"Service {service.name!r} is registered twice.")
        _check_service(service)
        self._services[service.name] = service

    def freeze(self) -> None:
        self._frozen = True

    def services(self) -> list[Service]:
        return list(self._services.values())

    def service(self, name: str) -> Service | None:
        return self._services.get(name)

    def action(self, service: str, name: str) -> ActionNode | None:
        found = self._services.get(service)
        return next((node for node in found.actions if node.name == name), None) if found else None

    def reaction(self, service: str, name: str) -> ReactionNode | None:
        found = self._services.get(service)
        return next((node for node in found.reactions if node.name == name), None) if found else None


def _check_name(kind: str, name: str) -> None:
    if not NAME.match(name):
        raise RegistryError(f"{kind} name {name!r} must match {NAME.pattern}.")


def _check_unique(kind: str, names: list[str]) -> None:
    duplicates = {name for name in names if names.count(name) > 1}
    if duplicates:
        raise RegistryError(f"Duplicate {kind}: {', '.join(sorted(duplicates))}.")


def _check_service(service: Service) -> None:
    _check_name("Service", service.name)
    if service.auth == "oauth2" and not service.provider:
        raise RegistryError(f"Service {service.name!r} uses oauth2 and needs a provider.")
    if not service.actions and not service.reactions:
        raise RegistryError(f"Service {service.name!r} offers nothing.")
    for kind, nodes, base in (
        ("action", service.actions, ActionNode),
        ("reaction", service.reactions, ReactionNode),
    ):
        _check_unique(f"{kind} in {service.name}", [node.name for node in nodes])
        for node in nodes:
            if not isinstance(node, base):
                raise RegistryError(f"{service.name}.{node.name} must be a {base.__name__}.")
            _check_node(f"{service.name}.{node.name}", node)
    for action in service.actions:
        if action.poll_interval < 1:
            raise RegistryError(f"{service.name}.{action.name} needs a poll_interval of at least 1 second.")


def _check_node(where: str, node: Node) -> None:
    _check_name("Node", node.name)
    _check_unique(f"field in {where}", [item.name for item in node.fields])
    _check_unique(f"output in {where}", [item.name for item in node.outputs])
    for item in node.fields:
        _check_name(f"Field of {where}", item.name)
        values = [option.value for option in item.options]
        if item.type == "select" and not values:
            raise RegistryError(f"Select field {where}.{item.name} has no options.")
        if item.type != "select" and values:
            raise RegistryError(f"Only select fields have options ({where}.{item.name}).")
        _check_unique(f"option in {where}.{item.name}", values)
    for item in node.outputs:
        _check_name(f"Output of {where}", item.name)
