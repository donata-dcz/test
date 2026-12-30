import { useEffect, useState } from 'react'
import { settingsApi } from '@/api/settings'

/**
 * The version the server reports (the release that is running). The one built into this page is only
 * shown while the server does not answer: it is the commit of the build, not always a release.
 */
export function useServerVersion(): string {
  const [version, setVersion] = useState<string>(__APP_VERSION__)
  useEffect(() => {
    const controller = new AbortController()
    settingsApi
      .version(controller.signal)
      .then((answer) => setVersion(answer.version))
      .catch(() => undefined)
    return () => controller.abort()
  }, [])
  return version
}
