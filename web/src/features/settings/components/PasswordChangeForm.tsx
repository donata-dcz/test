import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { validationErrors } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { PasswordField } from '@/components/ui/TextField'
import { authApi } from '@/api/auth'
import { focusFirstInvalid, isStrongPassword, PasswordCriteria, useAuth } from '@/features/auth'
import { settingsApi } from '@/api/settings'
import styles from './Settings.module.css'

type Field = 'current' | 'next' | 'confirm'

const SERVER_FIELDS: Record<string, Field> = { current_password: 'current', new_password: 'next' }

interface PasswordChangeFormProps {
  id: string
  onDone: () => void
  onCancel: () => void
}

export function PasswordChangeForm({ id, onDone, onCancel }: PasswordChangeFormProps) {
  const { t } = useTranslation()
  const { user, updateUser } = useAuth()
  const formRef = useRef<HTMLFormElement>(null)
  const [next, setNext] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [linkSent, setLinkSent] = useState<'sending' | 'sent' | 'failed' | null>(null)

  useEffect(() => formRef.current?.querySelector('input')?.focus(), [])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    const current = String(data.get('current') ?? '')
    const confirm = String(data.get('confirm') ?? '')
    const found: Partial<Record<Field, string>> = {}
    if (!current) found.current = t('auth.errors.required')
    if (!isStrongPassword(next)) found.next = t('auth.errors.passwordWeak')
    if (!confirm) found.confirm = t('auth.errors.required')
    else if (confirm !== next) found.confirm = t('auth.errors.mismatch')
    setErrors(found)
    setFailed(false)
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(formRef.current)
      return
    }
    setPending(true)
    try {
      updateUser(await settingsApi.changePassword(current, next))
      onDone()
    } catch (error) {
      const fields = validationErrors(error)
      if (fields.length === 0) setFailed(true)
      const mapped: Partial<Record<Field, string>> = {}
      for (const item of fields) {
        const field = SERVER_FIELDS[String(item.loc.at(-1))]
        if (!field) continue
        if (field === 'current') mapped.current = t('settings.password.wrongCurrent')
        else mapped.next = item.type === 'same_password' ? t('auth.reset.sameAsOld') : t('auth.errors.passwordWeak')
      }
      setErrors(mapped)
      focusFirstInvalid(formRef.current)
      setPending(false)
    }
  }

  async function sendLink() {
    if (!user || linkSent === 'sending') return
    setLinkSent('sending')
    try {
      await authApi.forgotPassword(user.email)
      setLinkSent('sent')
    } catch {
      setLinkSent('failed')
    }
  }

  return (
    <form id={id} ref={formRef} className={styles.passwordForm} noValidate onSubmit={(event) => void onSubmit(event)}>
      <p className={styles.formHint}>{t('common.required')}</p>
      <PasswordField
        label={t('settings.password.current')}
        name="current"
        autoComplete="current-password"
        required
        icon="lock"
        error={errors.current}
      />
      <PasswordField
        label={t('settings.password.new')}
        name="next"
        autoComplete="new-password"
        required
        value={next}
        onChange={(event) => setNext(event.target.value)}
        error={errors.next}
        aria-describedby={`${id}-criteria`}
      />
      <PasswordCriteria id={`${id}-criteria`} password={next} differentFromOld />
      <PasswordField
        label={t('settings.password.confirm')}
        name="confirm"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />
      {failed && (
        <Notice tone="danger" live="assertive">
          {t('common.genericError')}
        </Notice>
      )}
      <div className={styles.formActions}>
        <button
          type="button"
          className={styles.inlineLink}
          onClick={() => void sendLink()}
          disabled={linkSent === 'sending'}
        >
          {t('settings.password.forgot')}
        </button>
        <span className={styles.formButtons}>
          <Button variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={pending}>
            {t('settings.password.save')}
          </Button>
        </span>
      </div>
      <div aria-live="polite">
        {linkSent === 'sent' && user && (
          <Notice tone="success" icon="mail">
            {t('settings.password.linkSent', { email: user.email })}
          </Notice>
        )}
        {linkSent === 'failed' && <Notice tone="danger">{t('common.genericError')}</Notice>}
      </div>
    </form>
  )
}
