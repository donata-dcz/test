import type { CatalogService } from '@/features/services/types'
import type { StepNode, Workflow, WorkflowDefinition } from './types'

export function allSteps(definition: Pick<WorkflowDefinition, 'trigger' | 'reactions' | 'condition'>): StepNode[] {
  const { trigger, reactions, condition } = definition
  return [trigger, ...reactions, ...(condition ? [...condition.if_true, ...condition.if_false] : [])]
}

export function workflowServiceTitles(workflow: Workflow, catalog: CatalogService[]): string[] {
  const names = [...new Set(allSteps(workflow).map((step) => step.service))]
  return names.map((name) => catalog.find((service) => service.name === name)?.title ?? name)
}

export function byLastRun(a: Workflow, b: Workflow): number {
  return Date.parse(b.last_run?.started_at ?? '0') - Date.parse(a.last_run?.started_at ?? '0')
}
