import type { User } from '@/features/auth/types'
import {
  seedConnections,
  seedRuns,
  seedUsers,
  seedWorkflows,
  workflowsUsing,
  type StoredConnection,
  type StoredRun,
  type StoredWorkflow,
} from './data/seed'

interface AccountData {
  workflows: StoredWorkflow[]
  connections: StoredConnection[]
  runs: StoredRun[]
  oauthStates: Record<string, string>
}

export interface MockDb {
  users: (User & { password: string })[]
  accounts: Record<string, AccountData>
  failedLogins: number
  lockedUntil: number
  nextId: number
}

function seed(): MockDb {
  const workflows = seedWorkflows()
  const connections = seedConnections()
  for (const { service, status, expired_at } of connections)
    if (status === 'expired')
      workflowsUsing(workflows, service).forEach((workflow) =>
        Object.assign(workflow, { enabled: false, disabled_at: expired_at }),
      )
  return {
    users: seedUsers(),
    accounts: { u1: { workflows, connections, runs: seedRuns(workflows), oauthStates: {} } },
    failedLogins: 0,
    lockedUntil: 0,
    nextId: 100,
  }
}

const SESSION_KEY = 'area.mock.session'
const DB_KEY = 'area.mock.db'

function restore(): MockDb {
  const saved = import.meta.env.MODE === 'test' ? null : sessionStorage.getItem(DB_KEY)
  if (!saved) return seed()
  const restored = JSON.parse(saved) as MockDb
  // Older snapshots mixed all users' data, so ownership cannot be inferred.
  if (!restored.accounts) {
    sessionStorage.removeItem(SESSION_KEY)
    return seed()
  }
  return restored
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

export function accountData(userId: string): AccountData {
  return (db.accounts[userId] ??= { workflows: [], connections: [], runs: [], oauthStates: {} })
}

export function sessionData(): AccountData | undefined {
  const user = sessionUser()
  return user && accountData(user.id)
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
