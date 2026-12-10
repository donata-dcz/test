import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { SettingsView } from '@/features/settings'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function SettingsPage() {
  const { t } = useTranslation()
  const { section } = useParams()
  useDocumentTitle(t('settings.title'))
  return <SettingsView section={section} />
}
