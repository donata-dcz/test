import { useTranslation } from 'react-i18next'
import { HistoryView } from '@/features/history'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function HistoryPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('history.title'))
  return <HistoryView />
}
