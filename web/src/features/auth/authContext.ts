import { createContext } from 'react'
import type { User } from './types'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'expired'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  signIn: (user: User) => void
  signOut: (options?: { serverEnded?: boolean; notice?: string }) => Promise<void>
  updateUser: (user: User) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
