import { useTranslation } from 'react-i18next'
import { useApiQuery } from '@/hooks/useApiQuery'
import { servicesApi } from '@/api/services'
import { withPlanned } from '../plannedServices'

/** The server catalogue, plus the planned services (GitHub, Google, Notion) it does not offer yet. */
export function useCatalog() {
  const { i18n } = useTranslation()
  return useApiQuery(
    (signal) =>
      servicesApi
        .about(signal)
        .then(({ server }) => (server.services.length ? withPlanned(server.services, i18n.t.bind(i18n)) : [])),
    [i18n.language],
  )
}
