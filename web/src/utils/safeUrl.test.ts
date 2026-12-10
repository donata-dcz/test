import { describe, expect, it } from 'vitest'
import { safeUrl } from './safeUrl'

describe('safeUrl', () => {
  it('keeps HTTPS addresses and addresses of this site', () => {
    expect(safeUrl('https://accounts.google.com/o/oauth2/auth?state=a')).toBe(
      'https://accounts.google.com/o/oauth2/auth?state=a',
    )
    expect(safeUrl(`${window.location.origin}/oauth/github/callback`)).toBe(
      `${window.location.origin}/oauth/github/callback`,
    )
  })

  it('refuses scripts, data, plain HTTP elsewhere and broken values', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,<p>x</p>')).toBeNull()
    expect(safeUrl('http://evil.example/consent')).toBeNull()
    expect(safeUrl('not a url')).toBeNull()
    expect(safeUrl(null)).toBeNull()
  })
})
