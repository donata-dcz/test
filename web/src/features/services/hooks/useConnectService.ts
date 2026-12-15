import { useEffect, useRef, useState } from 'react'
import { safeUrl } from '@/utils/safeUrl'
import { servicesApi } from '@/api/services'

export function useConnectService() {
  const [pending, setPending] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function connect(service: string) {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(service)
    setFailed(null)
    try {
      const { authorization_url } = await servicesApi.connect(service, controller.signal)
      if (controller.signal.aborted) return
      const url = safeUrl(authorization_url)
      if (!url) throw new Error('Unsafe authorization URL')
      window.location.assign(url)
    } catch {
      if (controller.signal.aborted) return
      request.current = null
      setFailed(service)
      setPending(null)
    }
  }

  return { connect, pending, failed }
}
