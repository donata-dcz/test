import { useEffect, useState, type RefObject } from 'react'
import { useLocation } from 'react-router'

export function useTypedIn(region: RefObject<HTMLElement | null>): boolean {
  const { pathname } = useLocation()
  const [typed, setTyped] = useState<string | null>(null)
  useEffect(() => {
    const element = region.current
    if (!element) return
    const onInput = () => setTyped(pathname)
    element.addEventListener('input', onInput)
    return () => element.removeEventListener('input', onInput)
  }, [region, pathname])
  return typed === pathname
}
