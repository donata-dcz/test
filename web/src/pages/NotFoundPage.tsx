import { useTranslation } from 'react-i18next'
import { AppShell } from '@/components/layout/AppShell'
import { CenteredLayout } from '@/components/layout/CenteredLayout'
import { useAuth } from '@/features/auth'
import { NotFound } from '@/features/errors'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useShellAccount } from './useShellAccount'

export function NotFoundPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  useDocumentTitle(t('notFound.documentTitle'))
  const account = useShellAccount()
  return user ? (
    <AppShell account={account}>
      <NotFound signedIn />
    </AppShell>
  ) : (
    <CenteredLayout>
      <NotFound signedIn={false} />
    </CenteredLayout>
  )
}
