import type { Language } from '@/i18n'
import type { ThemePreference } from '@/theme/theme'

export interface User {
  id: string
  username: string
  email: string
  email_confirmed_at: string | null
  password_changed_at: string | null
  oidc: { provider: 'google'; email: string } | null
  preferences: { language: Language; theme: ThemePreference }
  session: { user_agent: string; started_at: string }
}

export interface LoginInput {
  email: string
  password: string
  remember: boolean
}

export interface RegisterInput {
  username: string
  email: string
  password: string
}

export interface ResetLink {
  email: string
  expires_at: string
}
