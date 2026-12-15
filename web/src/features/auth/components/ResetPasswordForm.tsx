import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ApiError, validationErrors } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { PasswordField } from '@/components/ui/TextField'
import { authApi } from '@/api/auth'
import { useAuth } from '../hooks/useAuth'
import type { ResetLink } from '../types'
import { focusFirstInvalid, isStrongPassword } from '../validation'
import { PasswordCriteria } from './PasswordCriteria'
import styles from './AuthForm.module.css'

interface ResetPasswordFormProps {
  token: string
  link: ResetLink
}

export function ResetPasswordForm({ token, link }: ResetPasswordFormProps) {
  const { t, i18n } = useTranslation()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const expiry = new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(
    new Date(link.expires_at),
  )

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const confirm = String(new FormData(event.currentTarget).get('confirm') ?? '')
    const next: typeof errors = {}
    if (!isStrongPassword(password)) next.password = t('auth.errors.passwordWeak')
    if (!confirm) next.confirm = t('auth.errors.required')
    else if (confirm !== password) next.confirm = t('auth.errors.mismatch')
    setErrors(next)
    setFailure(null)
    if (Object.keys(next).length) {
      focusFirstInvalid(formRef.current)
      return
    }
    setPending(true)
    try {
      signIn(await authApi.resetPassword(token, password))
      void navigate('/workflows', { replace: true })
    } catch (error) {
      setPending(false)
      if (validationErrors(error).length) {
        setErrors({ password: t('auth.reset.sameAsOld') })
        focusFirstInvalid(formRef.current)
      } else if (error instanceof ApiError && error.status === 400) setFailure(t('auth.reset.invalidText'))
      else
        setFailure(
          error instanceof ApiError && error.kind === 'network' ? t('common.networkError') : t('common.genericError'),
        )
    }
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('auth.reset.title')}</h1>
        <p className={styles.subtitle}>{t('auth.reset.for', { email: link.email })}</p>
        <p className={styles.hint}>{t('common.required')}</p>
      </div>
      {failure && (
        <Notice tone="danger" live="assertive">
          {failure}
        </Notice>
      )}
      <PasswordField
        label={t('auth.reset.newPassword')}
        name="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={errors.password}
        aria-describedby="reset-criteria"
      />
      <PasswordCriteria id="reset-criteria" password={password} differentFromOld />
      <PasswordField
        label={t('auth.confirmPassword')}
        name="confirm"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />
      <Button type="submit" fullWidth loading={pending}>
        {t('auth.reset.submit')}
      </Button>
      <p className={styles.expiry}>
        <Icon name="clock" size={16} />
        {t('auth.reset.expires', { time: expiry })}
      </p>
    </form>
  )
}
