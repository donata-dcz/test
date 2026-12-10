import { useCallback, useEffect, useEffectEvent, useState } from 'react'

export type QueryState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'error'; data?: undefined; error: unknown }
  | { status: 'success'; data: T; error?: undefined }

export interface ApiQuery<T> {
  state: QueryState<T>
  reload: () => void
  setData: (update: (data: T) => T) => void
}

type Settled<T> = { key: string } & ({ status: 'error'; error: unknown } | { status: 'success'; data: T })

export function useApiQuery<T>(load: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[]): ApiQuery<T> {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const key = JSON.stringify([...deps, attempt])

  const start = useEffectEvent((signal: AbortSignal) => load(signal))

  useEffect(() => {
    const controller = new AbortController()
    start(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSettled({ key, status: 'success', data })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setSettled({ key, status: 'error', error })
      },
    )
    return () => controller.abort()
  }, [key])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const setData = useCallback(
    (update: (data: T) => T) =>
      setSettled((current) => (current?.status === 'success' ? { ...current, data: update(current.data) } : current)),
    [],
  )

  let state: QueryState<T> = { status: 'loading' }
  if (settled?.key === key) {
    state = settled.status === 'success' ? { status: 'success', data: settled.data } : settled
  }
  return { state, reload, setData }
}
