
import uuid
from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import get_current_user
from app.db import get_session
from app.models import Execution, Workflow, WorkflowStep
from app.models.workflow import definition_from_steps, steps_from_definition
from app.scheduler import forget_position

router = APIRouter(prefix="/workflows", tags=["workflows"])


class StepNode(BaseModel):
    id: str = Field(max_length=16)
    service: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=64)
    params: dict[str, str] = {}
    on_missing: Literal["fail", "skip", "empty"] = "fail"


class ConditionNode(BaseModel):
    id: Literal["cond_1"] = "cond_1"
    left: str = Field(min_length=1, max_length=160)
    operator: Literal["equals", "not_equals", "contains", "not_contains"]
    right: str = Field(min_length=1, max_length=500)
    if_true: list[StepNode] = []
    if_false: list[StepNode] = []


class WorkflowDefinition(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)
    trigger: StepNode
    reactions: list[StepNode] = []
    condition: ConditionNode | None = None


def add_error(errors: list, error_location: list, message: str) -> None:
    errors.append({"type": "invalid_workflow", "loc": error_location, "msg": message})


def is_reaction_id(step_id: str) -> bool:
    if not step_id.startswith("node_"):
        return False
    text_after_node = step_id.removeprefix("node_")
    if text_after_node == "":
        return False
    for character in text_after_node:
        if character not in "0123456789":
            return False
    return True


def check_reaction(errors: list, ids_already_used: list, reaction: StepNode, error_location: list) -> None:
    if not is_reaction_id(reaction.id):
        add_error(errors, error_location, "This is not a reaction id: use node_2, node_3...")
    elif reaction.id in ids_already_used:
        add_error(errors, error_location, "This id is used by another step.")
    ids_already_used.append(reaction.id)


def validate_workflow(workflow: WorkflowDefinition) -> list:
    errors = []

    if workflow.name.strip() == "":
        add_error(errors, ["body", "name"], "The name must not be empty.")

    if workflow.trigger.id != "trigger":
        add_error(errors, ["body", "trigger", "id"], 'The id of the trigger must be "trigger".')

    ids_already_used = []

    for index in range(len(workflow.reactions)):
        reaction = workflow.reactions[index]
        check_reaction(errors, ids_already_used, reaction, ["body", "reactions", index, "id"])

    number_of_reactions = len(workflow.reactions)

    condition = workflow.condition
    if condition is not None:
        if condition.right.strip() == "":
            add_error(errors, ["body", "condition", "right"], "The value to compare must not be empty.")

        for index in range(len(condition.if_true)):
            reaction = condition.if_true[index]
            check_reaction(errors, ids_already_used, reaction, ["body", "condition", "if_true", index, "id"])

        for index in range(len(condition.if_false)):
            reaction = condition.if_false[index]
            check_reaction(errors, ids_already_used, reaction, ["body", "condition", "if_false", index, "id"])

        number_of_reactions = number_of_reactions + len(condition.if_true) + len(condition.if_false)

    if number_of_reactions == 0:
        add_error(errors, ["body", "reactions"], "A workflow needs at least one reaction.")

    return errors


class EnabledBody(BaseModel):
    enabled: bool


async def find_my_workflow(database: AsyncSession, workflow_id: uuid.UUID, user_id: uuid.UUID) -> Workflow:
    workflow = await database.get(Workflow, workflow_id)
    if workflow is None:
        raise HTTPException(404, "Workflow not found.")
    if workflow.owner_id != user_id:
        raise HTTPException(404, "Workflow not found.")
    return workflow


async def workflow_response(database: AsyncSession, workflow: Workflow) -> dict:
    steps_search = select(WorkflowStep).where(WorkflowStep.workflow_id == workflow.id)
    steps_result = await database.scalars(steps_search)
    steps = steps_result.all()

    workflow_answer = definition_from_steps(workflow, steps)
    workflow_answer["id"] = workflow.id
    workflow_answer["enabled"] = workflow.enabled
    workflow_answer["updated_at"] = workflow.updated_at
    workflow_answer["disabled_at"] = workflow.disabled_at

    # Retrieve the most recent execution of this workflow.
    last_execution_search = (
        select(Execution)
        .where(Execution.workflow_id == workflow.id)
        .order_by(Execution.created_at.desc())
        .limit(1)
    )
    last_execution = await database.scalar(last_execution_search)

    if last_execution is None:
        workflow_answer["last_run"] = None
    else:
        workflow_answer["last_run"] = {
            "id": last_execution.id,
            "status": "running" if last_execution.status == "pending" else last_execution.status,
            "started_at": last_execution.started_at or last_execution.created_at,
            "error": last_execution.error,
        }

    return workflow_answer


def save_steps(database: AsyncSession, workflow: Workflow, definition: WorkflowDefinition) -> None:
    definition_as_dict = definition.model_dump()
    steps = steps_from_definition(definition_as_dict)
    for step in steps:
        step.workflow_id = workflow.id
        database.add(step)


@router.get("")
async def list_workflows(user_id: uuid.UUID = Depends(get_current_user), database: AsyncSession = Depends(get_session)):
    workflows_search = select(Workflow).where(Workflow.owner_id == user_id)
    workflows_result = await database.scalars(workflows_search)
    workflows = workflows_result.all()

    items = []
    for workflow in workflows:
        workflow_answer = await workflow_response(database, workflow)
        items.append(workflow_answer)

    # not in the MVP
    stats = {"runs_this_week": 0, "failures_24h": 0}
    return {"items": items, "stats": stats}


@router.get("/{workflow_id}")
async def read_workflow(
    workflow_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    workflow = await find_my_workflow(database, workflow_id, user_id)
    return await workflow_response(database, workflow)


@router.post("", status_code=201)
async def create_workflow(
    new_workflow: WorkflowDefinition,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    errors = validate_workflow(new_workflow)
    if len(errors) > 0:
        raise HTTPException(422, errors)

    workflow = Workflow(owner_id=user_id, name=new_workflow.name, description=new_workflow.description, enabled=True)
    database.add(workflow)
    await database.flush()
    save_steps(database, workflow, new_workflow)
    await database.commit()
    await database.refresh(workflow)
    return await workflow_response(database, workflow)


@router.put("/{workflow_id}")
async def replace_workflow(
    workflow_id: uuid.UUID,
    new_workflow: WorkflowDefinition,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    workflow = await find_my_workflow(database, workflow_id, user_id)
    errors = validate_workflow(new_workflow)
    if len(errors) > 0:
        raise HTTPException(422, errors)

    workflow.name = new_workflow.name
    workflow.description = new_workflow.description
    workflow.version = workflow.version + 1
    trigger_search = select(WorkflowStep).where(
        WorkflowStep.workflow_id == workflow.id, WorkflowStep.kind == "trigger"
    )
    old_trigger = await database.scalar(trigger_search)
    new_trigger = new_workflow.trigger
    if (old_trigger.service, old_trigger.name, old_trigger.params) != (
        new_trigger.service,
        new_trigger.name,
        new_trigger.params,
    ):
        # the position in the old feed means nothing in the new one
        await forget_position(database, workflow.id)

    old_steps_removal = delete(WorkflowStep).where(WorkflowStep.workflow_id == workflow.id)
    await database.execute(old_steps_removal)
    save_steps(database, workflow, new_workflow)
    await database.commit()
    await database.refresh(workflow)
    return await workflow_response(database, workflow)


@router.patch("/{workflow_id}")
async def enable_workflow(
    workflow_id: uuid.UUID,
    change: EnabledBody,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    workflow = await find_my_workflow(database, workflow_id, user_id)
    if change.enabled and not workflow.enabled:
        # what happened during the pause is not replayed
        await forget_position(database, workflow.id)

    workflow.enabled = change.enabled
    if change.enabled:
        workflow.disabled_at = None
    else:
        workflow.disabled_at = datetime.now(UTC)

    await database.commit()
    await database.refresh(workflow)
    return await workflow_response(database, workflow)


@router.delete("/{workflow_id}", status_code=204)
async def delete_workflow(
    workflow_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user),
    database: AsyncSession = Depends(get_session),
):
    workflow = await find_my_workflow(database, workflow_id, user_id)
    await database.delete(workflow)
    await database.commit()
    return Response(status_code=204)
