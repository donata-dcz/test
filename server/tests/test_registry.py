import pytest

from app.connectors import CONNECTORS, build_registry
from app.registry import (
    ActionNode,
    Field,
    Option,
    Output,
    ReactionNode,
    Registry,
    RegistryError,
    Service,
    Text,
)
from app.registry.nodes import validate_fields

T = Text(fr="x", en="x")


class Ping(ReactionNode):
    name = "ping"
    description = T
    fields = (Field("target", T),)
    outputs = (Output("answer", T),)

    async def execute(self, context, params):
        return {"answer": "pong"}


class Tick(ActionNode):
    name = "tick"
    description = T

    async def poll(self, context, params, cursor):
        raise NotImplementedError


def service(**overrides) -> Service:
    values = dict(name="demo", title=T, description=T, auth="none", reactions=(Ping(),))
    return Service(**{**values, **overrides})


def test_every_connector_registers():
    registry = build_registry()
    assert [item.name for item in registry.services()] == [item.name for item in CONNECTORS]


def test_lookup_by_kind():
    registry = Registry()
    registry.register(service(actions=(Tick(),)))
    assert isinstance(registry.reaction("demo", "ping"), Ping)
    assert isinstance(registry.action("demo", "tick"), Tick)
    assert registry.action("demo", "ping") is None  # a REAction is not an Action
    assert registry.reaction("missing", "ping") is None


@pytest.mark.parametrize(
    "bad",
    [
        service(name="Demo"),
        service(name="demo-x"),
        service(auth="oauth2"),
        service(reactions=()),
        service(reactions=(Ping(), Ping())),
        service(actions=(Ping(),)),
    ],
    ids=["uppercase", "dash", "oauth2-without-provider", "empty", "duplicate-node", "reaction-as-action"],
)
def test_wrong_service_declarations_are_refused(bad):
    with pytest.raises(RegistryError):
        Registry().register(bad)


@pytest.mark.parametrize(
    "fields, outputs",
    [
        ((Field("a", T), Field("a", T)), ()),
        ((Field("day", T, type="select"),), ()),
        ((Field("day", T, options=(Option("x", T),)),), ()),
        ((), (Output("a", T), Output("a", T))),
        ((), (Output("file-id", T),)),
    ],
    ids=["duplicate-field", "select-without-options", "options-on-text", "duplicate-output", "bad-output-name"],
)
def test_wrong_node_declarations_are_refused(fields, outputs):
    node = type("Bad", (Ping,), {"fields": fields, "outputs": outputs})()
    with pytest.raises(RegistryError):
        Registry().register(service(reactions=(node,)))


def test_service_names_are_unique_and_registry_is_frozen():
    registry = Registry()
    registry.register(service())
    with pytest.raises(RegistryError):
        registry.register(service())
    registry.freeze()
    with pytest.raises(RegistryError):
        registry.register(service(name="other"))


FIELDS = (
    Field("text", T),
    Field("optional", T, required=False),
    Field("count", T, type="number"),
    Field("choice", T, type="select", options=(Option("a", T), Option("b", T))),
)


def codes(params):
    return {(error.field, error.code) for error in validate_fields(FIELDS, params)}


def test_common_parameter_rules():
    valid = {"text": "hi", "count": "3", "choice": "a"}
    assert codes(valid) == set()
    assert codes({**valid, "extra": "x"}) == {("extra", "V-PARAM-UNKNOWN")}
    assert codes({**valid, "text": "  "}) == {("text", "V-PARAM-REQUIRED")}
    assert codes({**valid, "count": "three"}) == {("count", "V-PARAM-NUMBER")}
    assert codes({**valid, "choice": "c"}) == {("choice", "V-PARAM-SELECT")}
    assert codes({**valid, "text": "x" * 10_001}) == {("text", "V-LIMIT")}


def test_references_follow_the_field_type():
    valid = {"text": "{{ trigger.title }} !", "choice": "a"}
    assert codes({**valid, "count": "{{ trigger.stars }}"}) == set()
    assert codes({**valid, "count": "{{ trigger.stars }} stars"}) == {("count", "V-PARAM-NUMBER")}
    assert codes({**valid, "count": "1", "choice": "{{ trigger.title }}"}) == {("choice", "V-PARAM-SELECT")}


def test_node_rules_run_after_common_rules():
    class Strict(Ping):
        def check(self, params):
            raise AssertionError("must not run when common rules fail")

    assert [error.code for error in Strict().validate({})] == ["V-PARAM-REQUIRED"]
