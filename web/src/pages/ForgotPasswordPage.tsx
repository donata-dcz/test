import { useTranslation } from 'react-i18next'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { ForgotPasswordForm } from '@/features/auth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.forgot.title'))
  return (
    <AuthLayout tagline={t('auth.panel.forgot.title')} taglineText={t('auth.panel.forgot.text')}>
      <ForgotPasswordForm />
    </AuthLayout>
  )
}
