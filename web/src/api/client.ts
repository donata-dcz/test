export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export type ApiErrorKind = 'network' | 'unauthorized' | 'rate-limited' | 'http'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number
  readonly retryAfterSeconds?: number
  readonly body?: unknown

  constructor(kind: ApiErrorKind, status: number, options: { retryAfterSeconds?: number; body?: unknown } = {}) {
    super(`API request failed (${kind}, ${status})`)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.retryAfterSeconds = options.retryAfterSeconds
    this.body = options.body
  }
}

type UnauthorizedListener = () => void
const unauthorizedListeners = new Set<UnauthorizedListener>()

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

export function parseRetryAfter(header: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds)
  const date = Date.parse(header)
  if (Number.isNaN(date)) return undefined
  return Math.max(0, Math.ceil((date - now) / 1000))
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined
  const type = response.headers.get('Content-Type') ?? ''
  return type.includes('application/json') ? response.json() : response.text()
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  timeoutMs?: number
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, signal, timeoutMs }: RequestOptions = {},
): Promise<T> {
  if (timeoutMs) {
    const timeout = AbortSignal.timeout(timeoutMs)
    signal = signal ? AbortSignal.any([signal, timeout]) : timeout
  }
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Accept-Language': document.documentElement.lang || 'fr',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError('network', 0)
  }

  const payload = await readBody(response).catch(() => undefined)

  if (response.ok) return payload as T

  if (response.status === 401) {
    unauthorizedListeners.forEach((listener) => listener())
    throw new ApiError('unauthorized', 401, { body: payload })
  }
  if (response.status === 429) {
    throw new ApiError('rate-limited', 429, {
      retryAfterSeconds: parseRetryAfter(response.headers.get('Retry-After')),
      body: payload,
    })
  }
  throw new ApiError('http', response.status, { body: payload })
}

export interface FieldError {
  loc: (string | number)[]
  msg: string
  type?: string
}

export function validationErrors(error: unknown): FieldError[] {
  if (!(error instanceof ApiError) || error.status !== 422) return []
  const detail = (error.body as { detail?: unknown } | undefined)?.detail
  return Array.isArray(detail) ? detail.filter((item): item is FieldError => typeof item?.msg === 'string') : []
}
