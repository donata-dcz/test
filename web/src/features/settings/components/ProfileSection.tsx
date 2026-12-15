import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError, validationErrors } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { TextField } from '@/components/ui/TextField'
import { focusFirstInvalid, isEmail, useAuth, type User } from '@/features/auth'
import { formatDate } from '@/utils/format'
import { settingsApi, type ProfileUpdate } from '@/api/settings'
import { SettingsCard } from './SettingsCard'
import styles from './Settings.module.css'

type Field = 'username' | 'email'

export function ProfileSection() {
  const { user } = useAuth()
  return user ? <ProfileForm user={user} /> : null
}

function ProfileForm({ user }: { user: User }) {
  const { t, i18n } = useTranslation()
  const { updateUser } = useAuth()
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [result, setResult] = useState<{ tone: 'success' | 'danger' | 'neutral'; text: string } | null>(null)
  const [pending, setPending] = useState(false)
  const [email, setEmail] = useState(user.email)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    const username = String(data.get('username') ?? '').trim()
    const nextEmail = String(data.get('email') ?? '').trim()
    const next: Partial<Record<Field, string>> = {}
    if (!username) next.username = t('auth.errors.required')
    if (!nextEmail) next.email = t('auth.errors.required')
    else if (!isEmail(nextEmail)) next.email = t('auth.errors.email')
    setErrors(next)
    setResult(null)
    if (Object.keys(next).length) {
      focusFirstInvalid(formRef.current)
      return
    }
    const changes: ProfileUpdate = {}
    if (username !== user.username) changes.username = username
    if (nextEmail.toLowerCase() !== user.email) changes.email = nextEmail
    if (!Object.keys(changes).length) {
      setResult({ tone: 'neutral', text: t('settings.profile.nothingChanged') })
      return
    }
    setPending(true)
    try {
      const updated = await settingsApi.update(changes)
      updateUser(updated)
      setEmail(updated.email)
      setResult({ tone: 'success', text: t('settings.saved') })
    } catch (error) {
      const fields: Partial<Record<Field, string>> = {}
      for (const detail of validationErrors(error)) {
        const field = detail.loc.at(-1)
        if (field === 'username' || field === 'email') fields[field] = detail.msg
      }
      if (error instanceof ApiError && error.status === 409) {
        const field = (error.body as { field?: Field } | undefined)?.field
        if (field === 'username' || field === 'email') fields[field] = t('settings.profile.taken')
      }
      setErrors(fields)
      if (Object.keys(fields).length) focusFirstInvalid(formRef.current)
      else
        setResult({
          tone: 'danger',
          text:
            error instanceof ApiError && error.kind === 'network' ? t('common.networkError') : t('settings.saveError'),
        })
    } finally {
      setPending(false)
    }
  }

  const emailChanged = email.trim().toLowerCase() !== user.email
  const emailHelp = emailChanged
    ? t('settings.profile.emailChange')
    : user.email_confirmed_at
      ? t('settings.profile.confirmedOn', { date: formatDate(user.email_confirmed_at, i18n.language) })
      : t('settings.profile.notConfirmed')

  return (
    <SettingsCard section="profile" title={t('settings.profile.title')} icon="user" text={t('settings.profile.text')}>
      <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => void onSubmit(event)}>
        <div className={styles.fields}>
          <TextField
            label={t('auth.username')}
            name="username"
            autoComplete="username"
            defaultValue={user.username}
            required
            error={errors.username}
          />
          <TextField
            label={t('auth.email')}
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            help={emailHelp}
            error={errors.email}
          />
        </div>
        {result && (
          <Notice tone={result.tone} live={result.tone === 'danger' ? 'assertive' : 'polite'}>
            {result.text}
          </Notice>
        )}
        <Button type="submit" loading={pending} className={styles.submit}>
          {t('settings.profile.save')}
        </Button>
      </form>
    </SettingsCard>
  )
}
