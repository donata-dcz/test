import { useTranslation } from 'react-i18next'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { RegisterForm } from '@/features/auth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function RegisterPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.register.title'))
  return (
    <AuthLayout tagline={t('auth.panel.login.title')} taglineText={t('auth.panel.login.text')} cookieNotice>
      <RegisterForm />
    </AuthLayout>
  )
}
