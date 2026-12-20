import type { CatalogService, Connection } from './types'

const KEY = 'area.local-accounts'

interface Stored {
  connections: Connection[]
  paused: string[]
}

function read(): Stored {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<Stored>) : {}
    return {
      connections: Array.isArray(parsed.connections) ? parsed.connections : [],
      paused: Array.isArray(parsed.paused) ? parsed.paused : [],
    }
  } catch {
    return { connections: [], paused: [] }
  }
}

function write(state: Stored) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage unavailable: the choice only lasts for this page */
  }
}

/**
 * Accounts and on/off choices kept in this browser. Used for services the server
 * cannot connect yet, and for pausing any service without touching the server.
 */
export const localAccounts = {
  connections(): Connection[] {
    return read().connections
  },
  pausedServices: () => read().paused,
  isLocal: (service: string) => read().connections.some((item) => item.service === service),
  isPaused: (service: string) => read().paused.includes(service),
  connect(service: CatalogService, account: string, describe: (name: string) => string) {
    const state = read()
    const scopes = [...service.actions, ...service.reactions].map((item) => ({
      scope: `${service.name}.${item.name}`,
      description: describe(item.name),
    }))
    const connection: Connection = {
      service: service.name,
      status: 'connected',
      account,
      connected_at: new Date().toISOString(),
      expired_at: null,
      workflows: [],
      scopes,
      denied: [],
      token_refreshed_at: null,
      manage_url: null,
      local: true,
    }
    write({ ...state, connections: [...state.connections.filter((item) => item.service !== service.name), connection] })
  },
  remove(service: string) {
    const state = read()
    write({
      connections: state.connections.filter((item) => item.service !== service),
      paused: state.paused.filter((name) => name !== service),
    })
  },
  setEnabled(service: string, enabled: boolean) {
    const state = read()
    const paused = state.paused.filter((name) => name !== service)
    write({ ...state, paused: enabled ? paused : [...paused, service] })
  },
}
