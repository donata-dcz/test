import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { TextField } from '@/components/ui/TextField'
import { useCountdown } from '@/hooks/useCountdown'
import { authApi } from '@/api/auth'
import { focusFirstInvalid, isEmail } from '../validation'
import styles from './AuthForm.module.css'

export function ForgotPasswordForm() {
  const { t } = useTranslation()
  const knownEmail = (useLocation().state as { email?: string } | null)?.email
  const formRef = useRef<HTMLFormElement>(null)
  const [error, setError] = useState<string>()
  const [failure, setFailure] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [retryUntil, setRetryUntil] = useState<number | null>(null)
  const secondsLeft = useCountdown(retryUntil)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email') ?? '')
    const message = !email.trim() ? t('auth.errors.required') : !isEmail(email) ? t('auth.errors.email') : undefined
    setError(message)
    setFailure(null)
    setSent(false)
    if (message) {
      focusFirstInvalid(formRef.current)
      return
    }
    setPending(true)
    try {
      await authApi.forgotPassword(email.trim())
      setSent(true)
    } catch (caught) {
      if (caught instanceof ApiError && caught.kind === 'rate-limited')
        setRetryUntil(Date.now() + (caught.retryAfterSeconds ?? 60) * 1000)
      else
        setFailure(
          caught instanceof ApiError && caught.kind === 'network' ? t('common.networkError') : t('common.genericError'),
        )
    } finally {
      setPending(false)
    }
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => void onSubmit(event)}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('auth.forgot.title')}</h1>
        <p className={styles.subtitle}>{t('auth.forgot.text')}</p>
        <p className={styles.hint}>{t('common.required')}</p>
      </div>
      <TextField
        label={t('auth.email')}
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={knownEmail}
        required
        error={error}
      />
      <Button type="submit" fullWidth loading={pending} disabled={secondsLeft > 0}>
        {t('auth.forgot.submit')}
      </Button>
      {sent && (
        <Notice tone="success" live="polite">
          {t('auth.forgot.sent')}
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
      <Link to="/login" className={`${styles.accentLink} ${styles.back}`}>
        <Icon name="arrow-right" size={16} className={styles.backIcon} />
        {t('auth.forgot.back')}
      </Link>
    </form>
  )
}
