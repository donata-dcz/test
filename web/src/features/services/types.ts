export interface CatalogField {
  name: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'select'
  required: boolean
  placeholder?: string
  options?: { value: string; label: string }[]
}

export interface CatalogOutput {
  name: string
  description?: string
}

export interface CatalogItem {
  name: string
  description: string
  fields: CatalogField[]
  outputs: CatalogOutput[]
}

export interface CatalogService {
  name: string
  title: string
  description: string
  auth: 'oauth2' | 'none'
  provider?: string
  /** Shown on the Services page but not offered by the server yet. */
  planned?: boolean
  actions: CatalogItem[]
  reactions: CatalogItem[]
}

export interface About {
  client: { host: string }
  server: { current_time: number; services: CatalogService[] }
}

export interface Connection {
  service: string
  status: 'connected' | 'expired'
  account: string
  connected_at: string
  expired_at: string | null
  workflows: { id: string; name: string }[]
  scopes: { scope: string; description: string }[]
  denied: string[]
  token_refreshed_at: string | null
  manage_url: string | null
  /** false when the person paused the service; absent means enabled. */
  enabled?: boolean
  /** Account kept in this browser only (the server cannot connect this service yet). */
  local?: boolean
}
