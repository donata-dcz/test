import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { CenteredLayout, CenteredMessage } from '@/components/layout/CenteredLayout'
import { ButtonLink } from '@/components/ui/Button'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function SessionExpiredPage() {
  const { t } = useTranslation()
  const { state } = useLocation()
  useDocumentTitle(t('auth.expired.title'))
  return (
    <CenteredLayout>
      <CenteredMessage
        icon="lock"
        title={t('auth.expired.title')}
        actions={
          <ButtonLink to="/login" state={state} replace fullWidth>
            {t('auth.expired.action')}
          </ButtonLink>
        }
      >
        <p>{t('auth.expired.text')}</p>
      </CenteredMessage>
    </CenteredLayout>
  )
}
