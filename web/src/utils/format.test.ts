import { describe, expect, it } from 'vitest'
import { cx } from './cx'
import { formatDate, formatDuration } from './format'

describe('format', () => {
  it('formats dates per language', () => {
    const date = new Date(2026, 11, 7)
    expect(formatDate(date, 'fr')).toBe('7 déc. 2026')
    expect(formatDate(date, 'en')).toBe('Dec 7, 2026')
  })

  it('formats short durations in seconds', () => {
    expect(formatDuration(3400, 'fr')).toBe('3,4 s')
    expect(formatDuration(3400, 'en')).toBe('3.4 s')
  })
})

describe('cx', () => {
  it('skips empty class names', () => {
    expect(cx('a', false, undefined, 'b')).toBe('a b')
  })
})
