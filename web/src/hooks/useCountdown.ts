import { useCallback, useSyncExternalStore } from 'react'

const secondsUntil = (until: number | null) =>
  until === null ? 0 : Math.max(0, Math.ceil((until - Date.now()) / 1000))

export function useCountdown(until: number | null): number {
  const subscribe = useCallback(
    (onTick: () => void) => {
      if (secondsUntil(until) === 0) return () => {}
      const timer = window.setInterval(() => {
        onTick()
        if (secondsUntil(until) === 0) window.clearInterval(timer)
      }, 1000)
      return () => window.clearInterval(timer)
    },
    [until],
  )
  return useSyncExternalStore(subscribe, () => secondsUntil(until))
}
