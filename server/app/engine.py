from datetime import UTC, datetime

import httpx

from app.registry import NodeContext


def replace_references(text, outputs):
    for step_id in outputs:
        step_outputs = outputs[step_id]
        for key in step_outputs:
            reference = "{{ " + step_id + "." + key + " }}"
            value = step_outputs[key]
            text = text.replace(reference, value)
    return text


def condition_is_true(left, operator, right):
    if operator == "equals":
        return left == right
    if operator == "not_equals":
        return left != right
    if operator == "contains":
        return right in left
    return right not in left


async def run_reaction(registry, context, reaction, outputs):
    params = {}
    for param_name in reaction["params"]:
        param_text = reaction["params"][param_name]
        params[param_name] = replace_references(param_text, outputs)

    node = registry.reaction(reaction["service"], reaction["name"])
    if node is None:
        raise ValueError("Unknown reaction: " + reaction["service"] + " " + reaction["name"])

    result = await node.execute(context, params)
    outputs[reaction["id"]] = result


async def run_workflow(registry, workflow, trigger_outputs):
    outputs = {"trigger": trigger_outputs}

    async with httpx.AsyncClient() as http:
        now = datetime.now(UTC)
        context = NodeContext(now=now, http=http)

        for reaction in workflow["reactions"]:
            await run_reaction(registry, context, reaction, outputs)

        condition = workflow["condition"]
        if condition is not None:
            left = replace_references(condition["left"], outputs)
            right = replace_references(condition["right"], outputs)
            if condition_is_true(left, condition["operator"], right):
                branch = condition["if_true"]
            else:
                branch = condition["if_false"]
            for reaction in branch:
                await run_reaction(registry, context, reaction, outputs)

    return outputs
