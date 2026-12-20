import { apiRequest } from './client'
import { localAccounts } from '@/features/services/localAccounts'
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
  async connections(signal?: AbortSignal): Promise<Connection[]> {
    const remote = await apiRequest<Connection[]>('/services/connections', { signal })
    const local = localAccounts.connections().filter((item) => !remote.some((other) => other.service === item.service))
    return [...remote, ...local].map((item) => ({ ...item, enabled: !localAccounts.isPaused(item.service) }))
  },
  setEnabled: (service: string, enabled: boolean) => Promise.resolve(localAccounts.setEnabled(service, enabled)),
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
  async disconnect(service: string) {
    if (localAccounts.isLocal(service)) return localAccounts.remove(service)
    localAccounts.setEnabled(service, true)
    return apiRequest<void>(`/services/${encodeURIComponent(service)}/connection`, { method: 'DELETE' })
  },
}
