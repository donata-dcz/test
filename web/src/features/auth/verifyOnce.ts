import { authApi } from '@/api/auth'
import type { User } from './types'

const pending = new Map<string, Promise<User>>()

export function verifyOnce(token: string): Promise<User> {
  let request = pending.get(token)
  if (!request) {
    request = authApi.verifyEmail(token)
    pending.set(token, request)
  }
  return request
}
