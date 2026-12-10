import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Notice } from '@/components/ui/Notice'
import { PasswordField, TextField } from '@/components/ui/TextField'
import { useCountdown } from '@/hooks/useCountdown'
import { authApi } from '../api'
import { useAuth } from '../hooks/useAuth'
import { focusFirstInvalid, isEmail } from '../validation'
import { OidcButton } from './OidcButton'
import styles from './AuthForm.module.css'

type Errors = { email?: string; password?: string }

export function LoginForm() {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [searchParams] = useSearchParams()
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<string | null>(
    searchParams.get('error') === 'oidc' ? t('auth.login.oidcFailed') : null,
  )
  const [retryUntil, setRetryUntil] = useState<number | null>(null)
  const [pending, setPending] = useState(false)
  const secondsLeft = useCountdown(retryUntil)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '')
    const password = String(data.get('password') ?? '')
    const next: Errors = {}
    if (!email.trim()) next.email = t('auth.errors.required')
    else if (!isEmail(email)) next.email = t('auth.errors.email')
    if (!password) next.password = t('auth.errors.required')
    setErrors(next)
    setFailure(null)
    if (Object.keys(next).length) {
      focusFirstInvalid(formRef.current)
      return
    }

    setPending(true)
    try {
      const user = await authApi.login({ email, password, remember: data.get('remember') === 'on' })
      signIn(user)
      const from = (location.state as { from?: string } | null)?.from
      void navigate(from ?? '/workflows', { replace: true })
    } catch (error) {
      setPending(false)
      if (error instanceof ApiError && error.kind === 'rate-limited') {
        setRetryUntil(Date.now() + (error.retryAfterSeconds ?? 60) * 1000)
      } else if (error instanceof ApiError && error.status === 401) setFailure(t('auth.login.invalid'))
      else if (error instanceof ApiError && error.status === 403) setFailure(t('auth.login.unconfirmed'))
      else if (error instanceof ApiError && error.kind === 'network') setFailure(t('common.networkError'))
      else setFailure(t('common.genericError'))
    }
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('auth.login.title')}</h1>
        <p className={styles.subtitle}>{t('auth.login.subtitle')}</p>
        <p className={styles.hint}>{t('common.required')}</p>
      </div>

      {notice && !failure && (
        <Notice tone="success" icon="circle-check" live="polite">
          {notice}
        </Notice>
      )}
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
        label={t('auth.email')}
        name="email"
        type="email"
        autoComplete="email"
        icon="mail"
        placeholder={t('auth.login.emailExample')}
        // oxlint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        required
        error={errors.email}
      />
      <PasswordField
        label={t('auth.password')}
        name="password"
        icon="lock"
        placeholder={t('auth.login.passwordExample')}
        autoComplete="current-password"
        required
        error={errors.password}
      />
      <div className={styles.row}>
        <Checkbox label={t('auth.login.remember')} name="remember" />
        <Link to="/forgot-password" className={styles.accentLink}>
          {t('auth.login.forgot')}
        </Link>
      </div>
      <Button type="submit" fullWidth loading={pending} disabled={secondsLeft > 0}>
        {t('auth.login.submit')}
      </Button>
      <p className={styles.divider}>{t('common.or')}</p>
      <OidcButton label={t('auth.login.google')} />
      <p className={styles.switchLine}>
        {t('auth.login.noAccount')} <Link to="/register">{t('auth.login.createAccount')}</Link>
      </p>
    </form>
  )
}
