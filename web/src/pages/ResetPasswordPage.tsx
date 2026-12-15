import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { CenteredLayout, CenteredMessage } from '@/components/layout/CenteredLayout'
import { ButtonLink } from '@/components/ui/Button'
import { authApi } from '@/api/auth'
import { clearHashToken, readHashToken, ResetPasswordForm } from '@/features/auth'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function ResetPasswordPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.reset.title'))
  const [token] = useState(readHashToken)
  useEffect(clearHashToken, [])
  const link = useApiQuery(
    (signal) => (token ? authApi.checkResetLink(token, signal) : Promise.reject(new Error('no token'))),
    [token],
  )

  if (link.state.status === 'loading')
    return (
      <CenteredLayout>
        <output>{t('common.loading')}</output>
      </CenteredLayout>
    )
  if (link.state.status === 'error' || !token)
    return (
      <CenteredLayout>
        <CenteredMessage
          icon="alert-triangle"
          tone="danger"
          title={t('auth.reset.invalidTitle')}
          actions={<ButtonLink to="/forgot-password">{t('auth.reset.askNew')}</ButtonLink>}
        >
          <p>{t('auth.reset.invalidText')}</p>
        </CenteredMessage>
      </CenteredLayout>
    )
  return (
    <AuthLayout tagline={t('auth.panel.reset.title')} taglineText={t('auth.panel.reset.text')}>
      <ResetPasswordForm token={token} link={link.state.data} />
    </AuthLayout>
  )
}
