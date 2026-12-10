import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest, onUnauthorized, parseRetryAfter } from './client'

const reply = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    }),
  )

afterEach(() => vi.unstubAllGlobals())

describe('apiRequest', () => {
  it('sends JSON with the session cookie and returns the parsed body', async () => {
    const fetchMock = reply(200, { ok: true })
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiRequest('/about.json', { method: 'POST', body: { a: 1 } })).resolves.toEqual({ ok: true })
    const [, init] = fetchMock.mock.calls[0]
    expect(init.credentials).toBe('include')
    expect(init.body).toBe('{"a":1}')
    expect(init.headers['Content-Type']).toBe('application/json')
  })

  it('notifies listeners and throws on 401', async () => {
    vi.stubGlobal('fetch', reply(401, { detail: 'expired' }))
    const listener = vi.fn()
    const stop = onUnauthorized(listener)

    await expect(apiRequest('/me')).rejects.toMatchObject({ kind: 'unauthorized', status: 401 })
    expect(listener).toHaveBeenCalledOnce()
    stop()
  })

  it('reads the retry delay of a 429 answer', async () => {
    vi.stubGlobal('fetch', reply(429, undefined, { 'Retry-After': '42' }))
    await expect(apiRequest('/auth/login')).rejects.toMatchObject({ kind: 'rate-limited', retryAfterSeconds: 42 })
  })

  it('turns a network failure into a network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const error = await apiRequest('/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ kind: 'network', status: 0 })
  })
})

describe('parseRetryAfter', () => {
  it('accepts seconds and HTTP dates', () => {
    expect(parseRetryAfter('30')).toBe(30)
    expect(parseRetryAfter('Wed, 07 Dec 2026 12:00:30 GMT', Date.parse('Wed, 07 Dec 2026 12:00:00 GMT'))).toBe(30)
    expect(parseRetryAfter(null)).toBeUndefined()
    expect(parseRetryAfter('soon')).toBeUndefined()
  })
})
