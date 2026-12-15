import { servicesApi } from '@/api/services'
import type { Connection } from './types'

const pending = new Map<string, Promise<Connection>>()

export function callbackOnce(service: string, code: string, state: string): Promise<Connection> {
  let request = pending.get(state)
  if (!request) {
    request = servicesApi.callback(service, code, state)
    pending.set(state, request)
  }
  return request
}
