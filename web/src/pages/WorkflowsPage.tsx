import { useTranslation } from 'react-i18next'
import { WorkflowsView } from '@/features/workflows'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function WorkflowsPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('workflows.title'))
  return <WorkflowsView />
}
