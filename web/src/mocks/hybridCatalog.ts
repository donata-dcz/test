import type { CatalogService } from '@/features/services/types'
import { catalog } from './data/catalog'
import { localize, type Lang } from './data/localize'

const activeCatalog = new Map<Lang, CatalogService[]>()

export function simulatedServices(lang: Lang): CatalogService[] {
  return localize(catalog, lang) as CatalogService[]
}

export function mergeCatalog(remote: CatalogService[], lang: Lang): CatalogService[] {
  // Timer belongs to FastAPI even when its registry is empty.
  const names = new Set(remote.map((service) => service.name))
  const extra = simulatedServices(lang).filter((service) => service.name !== 'timer' && !names.has(service.name))
  const services = [...remote, ...extra]
  activeCatalog.set(lang, services)
  return services
}

// Mock saves and run details must use the same definitions as the builder.
export function catalogFor(lang: Lang): CatalogService[] {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'hybrid') {
    return activeCatalog.get(lang) ?? simulatedServices(lang).filter((service) => service.name !== 'timer')
  }
  return simulatedServices(lang)
}
