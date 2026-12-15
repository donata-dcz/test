import { apiRequest } from './client'
import type { About, Connection } from '@/features/services/types'

export const servicesApi = {
  async about(signal?: AbortSignal): Promise<About> {
    const lang = document.documentElement.lang.startsWith('en') ? 'en' : 'fr'
    const about = await apiRequest<About>('/about.json', { signal, timeoutMs: 10000 })
    if (!Array.isArray(about?.server?.services)) throw new Error('Invalid service catalogue')
    if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === 'hybrid') {
      const { mergeCatalog } = await import('@/mocks/hybridCatalog')
      signal?.throwIfAborted()
      about.server.services = mergeCatalog(about.server.services, lang)
    }
    return about
  },
  connections: (signal?: AbortSignal) => apiRequest<Connection[]>('/services/connections', { signal }),
  connect: (service: string, signal?: AbortSignal) =>
    apiRequest<{ authorization_url: string }>(`/services/${encodeURIComponent(service)}/connect`, {
      method: 'POST',
      signal,
    }),
  callback: (service: string, code: string, state: string) =>
    apiRequest<Connection>(`/services/${encodeURIComponent(service)}/callback`, {
      method: 'POST',
      body: { code, state },
    }),
  disconnect: (service: string) =>
    apiRequest<void>(`/services/${encodeURIComponent(service)}/connection`, { method: 'DELETE' }),
}
