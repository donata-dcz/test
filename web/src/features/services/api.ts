import { apiRequest } from '@/api/client'
import type { About, Connection } from './types'

export const servicesApi = {
  about: (signal?: AbortSignal) => apiRequest<About>('/about.json', { signal }),
  connections: (signal?: AbortSignal) => apiRequest<Connection[]>('/services/connections', { signal }),
  connect: (service: string) =>
    apiRequest<{ authorization_url: string }>(`/services/${encodeURIComponent(service)}/connect`, { method: 'POST' }),
  callback: (service: string, code: string, state: string) =>
    apiRequest<Connection>(`/services/${encodeURIComponent(service)}/callback`, {
      method: 'POST',
      body: { code, state },
    }),
  disconnect: (service: string) =>
    apiRequest<void>(`/services/${encodeURIComponent(service)}/connection`, { method: 'DELETE' }),
}
