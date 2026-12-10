import { useTranslation } from 'react-i18next'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { LoginForm } from '@/features/auth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function LoginPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.login.title'))
  return (
    <AuthLayout tagline={t('auth.panel.login.title')} taglineText={t('auth.panel.login.text')} cookieNotice>
      <LoginForm />
    </AuthLayout>
  )
}
