import { API_URL, apiRequest } from './client'
import type { LoginInput, RegisterInput, ResetLink, User } from '@/features/auth/types'

export const authApi = {
  session: (signal?: AbortSignal) => apiRequest<{ user: User | null }>('/auth/session', { signal }),
  login: (input: LoginInput) => apiRequest<User>('/auth/login', { method: 'POST', body: input }),
  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),
  register: (input: RegisterInput) => apiRequest<void>('/auth/register', { method: 'POST', body: input }),
  resendVerification: (email: string) =>
    apiRequest<void>('/auth/verify-email/resend', { method: 'POST', body: { email } }),
  verifyEmail: (token: string) => apiRequest<User>('/auth/verify-email', { method: 'POST', body: { token } }),
  forgotPassword: (email: string) => apiRequest<void>('/auth/forgot-password', { method: 'POST', body: { email } }),
  checkResetLink: (token: string, signal?: AbortSignal) =>
    apiRequest<ResetLink>('/auth/reset-password/check', { method: 'POST', body: { token }, signal }),
  resetPassword: (token: string, password: string) =>
    apiRequest<User>('/auth/reset-password', { method: 'POST', body: { token, password } }),
}

export const OIDC_GOOGLE_URL = `${API_URL}/auth/oidc/google/login`
