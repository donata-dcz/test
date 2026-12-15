export type OnMissing = 'fail' | 'skip' | 'empty'

export interface StepNode {
  id: string
  service: string
  name: string
  params: Record<string, string>
  on_missing: OnMissing
}

export const CONDITION_OPERATORS = ['equals', 'not_equals', 'contains', 'not_contains'] as const
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number]

export interface ConditionNode {
  id: string
  left: string
  operator: ConditionOperator
  right: string
  if_true: StepNode[]
  if_false: StepNode[]
}

export interface WorkflowDefinition {
  name: string
  description: string
  trigger: StepNode
  reactions: StepNode[]
  condition: ConditionNode | null
}

export type RunStatus = 'success' | 'failed' | 'skipped' | 'running'

export interface LastRun {
  id: string
  status: RunStatus
  started_at: string
  error: string | null
}

export interface Workflow extends WorkflowDefinition {
  id: string
  enabled: boolean
  updated_at: string
  disabled_at: string | null
  last_run: LastRun | null
}

export interface WorkflowList {
  items: Workflow[]
  stats: { runs_this_week: number; failures_24h: number }
}

export interface Health {
  status: 'ok' | 'down'
  checks: Record<string, 'ok' | 'down'>
}
