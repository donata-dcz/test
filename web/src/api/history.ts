import { apiRequest } from './client'
import type { RunDetail, RunPage, RunPeriod, RunStatusFilter } from '@/features/history/types'

export interface RunQuery {
  search: string
  status: RunStatusFilter
  period: RunPeriod
  page: number
  workflow?: string
}

export const RUN_PAGE_SIZE = 8

export const historyApi = {
  list: (query: RunQuery, signal?: AbortSignal) => {
    const params = new URLSearchParams({
      status: query.status,
      period: query.period,
      page: String(query.page),
      page_size: String(RUN_PAGE_SIZE),
    })
    if (query.search) params.set('q', query.search)
    if (query.workflow) params.set('workflow', query.workflow)
    return apiRequest<RunPage>(`/runs?${params}`, { signal })
  },
  get: (id: string, signal?: AbortSignal) => apiRequest<RunDetail>(`/runs/${encodeURIComponent(id)}`, { signal }),
}
