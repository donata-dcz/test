import { apiRequest } from './client'
import type { User } from '@/features/auth/types'
import type { DataSummary } from '@/features/settings/types'

export interface ProfileUpdate {
  username?: string
  email?: string
  preferences?: Partial<User['preferences']>
}

export const settingsApi = {
  update: (changes: ProfileUpdate) => apiRequest<User>('/users/me', { method: 'PATCH', body: changes }),
  version: (signal?: AbortSignal) => apiRequest<{ version: string; commit: string }>('/version', { signal }),
  exportData: () => apiRequest<unknown>('/users/me/export'),
  summary: (signal?: AbortSignal) => apiRequest<DataSummary>('/users/me/summary', { signal }),
  deleteAccount: (confirmation: string) => apiRequest<void>('/users/me', { method: 'DELETE', body: { confirmation } }),
  changePassword: (current: string, next: string) =>
    apiRequest<User>('/users/me/password', {
      method: 'POST',
      body: { current_password: current, new_password: next },
    }),
  unlinkGoogle: (password: string) => apiRequest<User>('/auth/oidc/google', { method: 'DELETE', body: { password } }),
}
