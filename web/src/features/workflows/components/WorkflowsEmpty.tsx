import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'

export function WorkflowsEmpty() {
  const { t } = useTranslation()
  return (
    <>
      <EmptyState
        icon="git-branch"
        title={t('workflows.empty.title')}
        description={t('workflows.empty.text')}
        actions={
          <>
            <ButtonLink to="/workflows/new" icon="plus">
              {t('nav.createWorkflow')}
            </ButtonLink>
            <ButtonLink to="/services" variant="secondary" icon="plug-connected">
              {t('workflows.empty.connect')}
            </ButtonLink>
          </>
        }
      />
    </>
  )
}
