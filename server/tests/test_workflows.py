from app.routers.workflows import WorkflowDefinition, validate_workflow


def make_workflow():
    return {
        "name": "Mail to Drive",
        "trigger": {"id": "trigger", "service": "gmail", "name": "new_email"},
        "reactions": [{"id": "node_2", "service": "drive", "name": "upload"}],
        "condition": {
            "left": "{{ trigger.subject }}",
            "operator": "contains",
            "right": "invoice",
            "if_true": [{"id": "node_3", "service": "slack", "name": "post"}],
        },
    }


def test_a_good_workflow_has_no_error():
    workflow_data = make_workflow()
    workflow = WorkflowDefinition.model_validate(workflow_data)
    assert validate_workflow(workflow) == []


def test_a_workflow_needs_a_reaction():
    workflow_data = make_workflow()
    workflow_data["reactions"] = []
    workflow_data["condition"] = None
    workflow = WorkflowDefinition.model_validate(workflow_data)
    errors = validate_workflow(workflow)
    assert len(errors) == 1
    assert errors[0]["loc"] == ["body", "reactions"]


def test_two_steps_cannot_have_the_same_id():
    workflow_data = make_workflow()
    workflow_data["condition"]["if_true"][0]["id"] = "node_2"
    workflow = WorkflowDefinition.model_validate(workflow_data)
    errors = validate_workflow(workflow)
    assert len(errors) == 1
    assert errors[0]["loc"] == ["body", "condition", "if_true", 0, "id"]


def test_workflows_need_to_be_signed_in(client):
    response = client.get("/workflows")
    assert response.status_code == 401
    response = client.post("/workflows", json=make_workflow())
    assert response.status_code == 401
