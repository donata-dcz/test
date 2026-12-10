import { useTranslation } from 'react-i18next'
import { ServicesView } from '@/features/services'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function ServicesPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('services.title'))
  return <ServicesView />
}
