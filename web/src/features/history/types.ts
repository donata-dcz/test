import type { RunStatus } from '@/features/workflows/types'

export interface RunSummary {
  id: string
  number: number
  workflow_id: string
  workflow_name: string
  status: RunStatus
  event: string
  started_at: string
  duration_ms: number | null
}

export interface RunPage {
  items: RunSummary[]
  total: number
  page: number
  page_size: number
}

export type RunStatusFilter = 'all' | 'failed' | 'success'
export type RunPeriod = '24h' | '7d' | '30d'

export interface RunStep {
  node_id: string
  kind: 'trigger' | 'reaction' | 'condition' | 'branch'
  service_title: string | null
  title: string
  branch: 'true' | 'false' | null
  size: number
  status: 'success' | 'failed' | 'not_run'
  duration_ms: number | null
  data: { key: string; value: string }[]
  error: string | null
}

export interface RunDetail extends RunSummary {
  finished_at: string | null
  steps: RunStep[]
  steps_total: number
  steps_executed: number
  explanation: string[]
  origin: { source: string; identifier: string; received_at: string }
}
