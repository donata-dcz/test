import { useTranslation } from 'react-i18next'
import { useApiQuery } from '@/hooks/useApiQuery'
import { servicesApi } from '@/api/services'

export function useCatalog() {
  const { i18n } = useTranslation()
  return useApiQuery((signal) => servicesApi.about(signal).then((about) => about.server.services), [i18n.language])
}
