import { apiRequest } from './client'
import type { Health, Workflow, WorkflowDefinition, WorkflowList } from '@/features/workflows/types'

export const workflowsApi = {
  list: (signal?: AbortSignal) => apiRequest<WorkflowList>('/workflows', { signal }),
  get: (id: string, signal?: AbortSignal) => apiRequest<Workflow>(`/workflows/${encodeURIComponent(id)}`, { signal }),
  create: (definition: WorkflowDefinition) => apiRequest<Workflow>('/workflows', { method: 'POST', body: definition }),
  update: (id: string, definition: WorkflowDefinition) =>
    apiRequest<Workflow>(`/workflows/${encodeURIComponent(id)}`, { method: 'PUT', body: definition }),
  setEnabled: (id: string, enabled: boolean) =>
    apiRequest<Workflow>(`/workflows/${encodeURIComponent(id)}`, { method: 'PATCH', body: { enabled } }),
  remove: (id: string) => apiRequest<void>(`/workflows/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  health: (signal?: AbortSignal) => apiRequest<Health>('/healthz', { signal, timeoutMs: 10000 }),
}
