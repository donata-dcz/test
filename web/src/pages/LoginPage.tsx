import { useTranslation } from 'react-i18next'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { LoginForm } from '@/features/auth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function LoginPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.login.title'))
  return (
    <AuthLayout cookieNotice>
      <LoginForm />
    </AuthLayout>
  )
}
