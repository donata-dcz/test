import { useState } from 'react'
import { safeUrl } from '@/utils/safeUrl'
import { servicesApi } from '../api'

export function useConnectService() {
  const [pending, setPending] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  async function connect(service: string) {
    setPending(service)
    setFailed(null)
    try {
      const { authorization_url } = await servicesApi.connect(service)
      const url = safeUrl(authorization_url)
      if (!url) throw new Error('Unsafe authorization URL')
      window.location.assign(url)
    } catch {
      setFailed(service)
      setPending(null)
    }
  }

  return { connect, pending, failed }
}
