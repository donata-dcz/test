import asyncio

from app.engine import condition_is_true, replace_references, run_workflow


class FakeDiscord:
    def __init__(self):
        self.messages = []

    def reaction(self, service, name):
        return self

    async def execute(self, context, params):
        self.messages.append(params["message"])
        return {}


def make_reaction(reaction_id, message):
    return {"id": reaction_id, "service": "discord", "name": "post", "params": {"message": message}}


def make_workflow():
    first_reaction = make_reaction("node_2", "New article: {{ trigger.title }}")
    second_reaction = make_reaction("node_3", "Second message")
    reaction_if_true = make_reaction("node_4", "It is a release")
    return {
        "reactions": [first_reaction, second_reaction],
        "condition": {
            "left": "{{ trigger.title }}",
            "operator": "contains",
            "right": "release",
            "if_true": [reaction_if_true],
            "if_false": [],
        },
    }


def test_replace_references():
    outputs = {"trigger": {"title": "Hello"}}
    assert replace_references("Title: {{ trigger.title }}", outputs) == "Title: Hello"


def test_the_four_operators():
    assert condition_is_true("abc", "equals", "abc") == True
    assert condition_is_true("abc", "not_equals", "abc") == False
    assert condition_is_true("abc", "contains", "b") == True
    assert condition_is_true("abc", "not_contains", "b") == False


def test_a_workflow_runs_when_the_condition_is_true():
    fake_discord = FakeDiscord()
    workflow = make_workflow()
    trigger_outputs = {"title": "Python release"}
    workflow_run = run_workflow(fake_discord, workflow, trigger_outputs)
    asyncio.run(workflow_run)
    assert fake_discord.messages == ["New article: Python release", "Second message", "It is a release"]


def test_a_workflow_runs_when_the_condition_is_false():
    fake_discord = FakeDiscord()
    workflow = make_workflow()
    trigger_outputs = {"title": "Interview"}
    workflow_run = run_workflow(fake_discord, workflow, trigger_outputs)
    asyncio.run(workflow_run)
    assert fake_discord.messages == ["New article: Interview", "Second message"]
