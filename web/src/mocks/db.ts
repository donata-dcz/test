import type { User } from '@/features/auth/types'
import type { RunDetail } from '@/features/history/types'
import type { Workflow } from '@/features/workflows/types'
import { seedConnections, seedRuns, seedUsers, seedWorkflows } from './data/seed'

export interface MockDb {
  users: (User & { password: string })[]
  workflows: Workflow[]
  connections: ReturnType<typeof seedConnections>
  runs: RunDetail[]
  oauthStates: Record<string, string>
  failedLogins: number
  lockedUntil: number
  nextId: number
}

function seed(): MockDb {
  const workflows = seedWorkflows()
  return {
    users: seedUsers(),
    workflows,
    connections: seedConnections(),
    runs: seedRuns(workflows),
    oauthStates: {},
    failedLogins: 0,
    lockedUntil: 0,
    nextId: 100,
  }
}

const SESSION_KEY = 'area.mock.session'
const DB_KEY = 'area.mock.db'

function restore(): MockDb {
  const saved = import.meta.env.MODE === 'test' ? null : sessionStorage.getItem(DB_KEY)
  return saved ? (JSON.parse(saved) as MockDb) : seed()
}

export let db = restore()

if (import.meta.env.MODE !== 'test')
  window.addEventListener('pagehide', () => sessionStorage.setItem(DB_KEY, JSON.stringify(db)))

export function resetDb(): void {
  db = seed()
  sessionStorage.removeItem(SESSION_KEY)
}

export function sessionUser(): (User & { password: string }) | undefined {
  const id = sessionStorage.getItem(SESSION_KEY)
  return db.users.find((user) => user.id === id)
}

export function openSession(userId: string): void {
  sessionStorage.setItem(SESSION_KEY, userId)
}

export function closeSession(): void {
  sessionStorage.removeItem(SESSION_KEY)
}

export function publicUser({ password: _password, ...user }: User & { password: string }): User {
  return user
}
