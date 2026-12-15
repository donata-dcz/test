import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCountdown } from './useCountdown'

describe('useCountdown', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('counts from the full delay when it starts long after mounting', () => {
    const { result, rerender } = renderHook(({ until }) => useCountdown(until), {
      initialProps: { until: null as number | null },
    })
    expect(result.current).toBe(0)
    act(() => vi.advanceTimersByTime(5000))
    rerender({ until: Date.now() + 60_000 })
    expect(result.current).toBe(60)
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current).toBe(59)
  })

  it('reaches zero and stays there once the delay is over', () => {
    const until = Date.now() + 2000
    const { result } = renderHook(() => useCountdown(until))
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
})
