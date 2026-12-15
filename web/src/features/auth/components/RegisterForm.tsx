import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { demoMode } from '@/demo'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Notice } from '@/components/ui/Notice'
import { PasswordField, TextField } from '@/components/ui/TextField'
import { useCountdown } from '@/hooks/useCountdown'
import { authApi } from '@/api/auth'
import { focusFirstInvalid, isEmail, isStrongPassword } from '../validation'
import { OidcButton } from './OidcButton'
import { PasswordCriteria } from './PasswordCriteria'
import styles from './AuthForm.module.css'

type Field = 'username' | 'email' | 'password' | 'confirm' | 'terms'

export function RegisterForm() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [retryUntil, setRetryUntil] = useState<number | null>(null)
  const [pending, setPending] = useState(false)
  const [password, setPassword] = useState('')
  const secondsLeft = useCountdown(retryUntil)
  const previousEmail = (location.state as { email?: string } | null)?.email ?? ''

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const username = String(data.get('username') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const confirm = String(data.get('confirm') ?? '')
    const next: Partial<Record<Field, string>> = {}
    if (!username) next.username = t('auth.errors.required')
    if (!email) next.email = t('auth.errors.required')
    else if (!isEmail(email)) next.email = t('auth.errors.email')
    if (!isStrongPassword(password)) next.password = t('auth.errors.passwordWeak')
    if (!confirm) next.confirm = t('auth.errors.required')
    else if (confirm !== password) next.confirm = t('auth.errors.mismatch')
    if (data.get('terms') !== 'on') next.terms = t('auth.errors.terms')
    setErrors(next)
    setFailure(null)
    if (Object.keys(next).length) {
      focusFirstInvalid(formRef.current)
      return
    }

    setPending(true)
    try {
      await authApi.register({ username, email, password })
      void navigate('/verify-email', { state: { email, sentAt: Date.now() } })
    } catch (error) {
      setPending(false)
      if (error instanceof ApiError && error.kind === 'rate-limited')
        setRetryUntil(Date.now() + (error.retryAfterSeconds ?? 60) * 1000)
      else if (error instanceof ApiError && error.status === 409) setFailure(t('auth.register.taken'))
      else if (error instanceof ApiError && error.status === 422) setErrors({ password: t('auth.errors.passwordWeak') })
      else if (error instanceof ApiError && error.kind === 'network') setFailure(t('common.networkError'))
      else setFailure(t('common.genericError'))
    }
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('auth.register.title')}</h1>
        <p className={styles.subtitle}>{t('auth.register.subtitle')}</p>
        <p className={styles.hint}>{t('common.required')}</p>
        {demoMode && <p className={styles.hint}>{t('legal.testWarning')}</p>}
      </div>

      {failure && (
        <Notice tone="danger" live="assertive">
          {failure}
        </Notice>
      )}
      {retryUntil !== null && (
        <Notice tone={secondsLeft > 0 ? 'danger' : 'neutral'} icon="clock" live="polite">
          {secondsLeft > 0 ? t('common.rateLimited', { count: secondsLeft }) : t('common.rateLimitedNow')}
        </Notice>
      )}

      <TextField
        label={t('auth.username')}
        name="username"
        autoComplete="username"
        required
        help={t('auth.register.usernameHelp')}
        error={errors.username}
      />
      <TextField
        label={t('auth.email')}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={previousEmail}
        help={t('auth.register.emailHelp')}
        error={errors.email}
      />
      <PasswordField
        label={t('auth.password')}
        name="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={errors.password}
        aria-describedby="register-criteria"
      />
      <PasswordCriteria id="register-criteria" password={password} />
      <PasswordField
        label={t('auth.confirmPassword')}
        name="confirm"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />

      <Notice tone="neutral" icon="lock">
        <p>{t('auth.register.gdpr')}</p>
        <Link to="/legal/privacy">{t('auth.register.gdprLink')}</Link>
      </Notice>

      <Checkbox label={t('auth.register.terms')} name="terms" required error={errors.terms} />
      <Button type="submit" fullWidth loading={pending} disabled={secondsLeft > 0}>
        {t('auth.register.submit')}
      </Button>
      <p className={styles.divider}>{t('common.or')}</p>
      <OidcButton label={t('auth.register.google')} />
      <p className={styles.switchLine}>
        {t('auth.register.hasAccount')} <Link to="/login">{t('auth.register.login')}</Link>
      </p>
    </form>
  )
}
