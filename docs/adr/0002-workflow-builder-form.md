# ADR 0002: Workflow builder as a step list

- **Status:** accepted
- **Date:** 2026-12-04
- **Scope:** web client, workflow builder

## Context

A workflow has one trigger (an Action), an ordered chain of REActions, and at
most one condition. The condition opens two branches that never merge. Later
steps can reuse results of earlier ones (`{{ trigger.subject }}`,
`{{ node_2.file_id }}`).

The builder must be usable with a keyboard and a screen reader (WCAG 2.2 AA).

## Options

| Option | Accessibility | Cost | Fit for the model |
|--------|---------------|------|-------------------|
| Ordered step list; the condition step shows its two branches as two nested lists | Native form controls and buttons, full keyboard use | Low | Matches the rules exactly: a linear chain, one condition, no merge |
| Node canvas (for example React Flow) | Drag-and-drop and free-form graphs are hard to make keyboard and screen-reader accessible | High | More general than the model allows, so the client would have to forbid most of what the canvas can draw |

## Decision

Build the workflow builder as a **vertical step list**:

- three areas: the catalogue of Actions and REActions on the left, the chain
  of steps in the middle, the settings of the selected step on the right;
- one card per step, numbered, with its type and service;
- the forms of each step are generated from the catalogue returned by the
  server (`/about.json`);
- the keys published by earlier steps are listed with an "Insert" button that
  adds `{{ step.key }}` to the field;
- the condition step holds two lists, one per branch;
- steps are added from the catalogue and removed from their settings, with
  buttons, never with drag-and-drop;
- the builder needs a screen at least 1024 pixels wide; below that, a workflow
  is shown read-only and can only be enabled or disabled.

## Consequences

- Every action of the builder has a keyboard path and an accessible name.
- The step list cannot draw a graph the server would reject (two conditions,
  merging branches).
- The visual overview of a large workflow is weaker than on a canvas. A canvas
  view can be added later as an extra, never as the only way to edit.
- Validation stays on the server: the builder shows the errors it returns
  (422) next to the step concerned.
