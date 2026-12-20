import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { PasswordField } from '@/components/ui/TextField'
import { useAuth } from '@/features/auth'
import { settingsApi } from '@/api/settings'
import { passwordAge } from '../passwordAge'
import { PasswordChangeForm } from './PasswordChangeForm'
import { SettingRow, SettingsCard } from './SettingsCard'
import styles from './Settings.module.css'

const FORM_ID = 'password-change'
const UNLINK_FORM_ID = 'unlink-google'

export function SecuritySection() {
  const { t, i18n } = useTranslation()
  const { user, updateUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [passwordError, setPasswordError] = useState<string | undefined>()
  const [result, setResult] = useState<'unlinked' | 'failed' | 'passwordChanged' | null>(null)
  if (!user) return null

  const hasPassword = user.password_changed_at !== null

  async function unlink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const password = String(new FormData(event.currentTarget).get('password') ?? '')
    if (!password) {
      setPasswordError(t('auth.errors.required'))
      return
    }
    setPending(true)
    setPasswordError(undefined)
    try {
      updateUser(await settingsApi.unlinkGoogle(password))
      setResult('unlinked')
      setConfirming(false)
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) setPasswordError(t('settings.password.wrongCurrent'))
      else {
        setResult('failed')
        setConfirming(false)
      }
    } finally {
      setPending(false)
    }
  }

  const closeUnlink = () => {
    setConfirming(false)
    setPasswordError(undefined)
  }

  return (
    <SettingsCard section="security" title={t('settings.security.title')} icon="lock">
      <SettingRow
        icon={
          <span className={styles.rowIcon}>
            <Icon name="lock" size={20} />
          </span>
        }
        label={t('settings.security.password')}
        help={
          user.password_changed_at
            ? t('settings.security.changedAgo', { when: passwordAge(user.password_changed_at, i18n.language) })
            : t('settings.security.noPassword')
        }
        control={
          hasPassword ? (
            !editing && (
              <Button
                variant="secondary"
                onClick={() => {
                  setEditing(true)
                  setResult(null)
                }}
              >
                {t('settings.security.changePassword')}
              </Button>
            )
          ) : (
            <ButtonLink to="/forgot-password" state={{ email: user.email }} variant="secondary">
              {t('settings.security.setPassword')}
            </ButtonLink>
          )
        }
      />
      {editing && (
        <PasswordChangeForm
          id={FORM_ID}
          onCancel={() => setEditing(false)}
          onDone={() => {
            setEditing(false)
            setResult('passwordChanged')
          }}
        />
      )}
      {user.oidc && (
        <SettingRow
          divided
          icon={
            <span className={styles.rowIcon}>
              <Icon name="brand-google" size={20} />
            </span>
          }
          label={
            <>
              {t('settings.security.google')}
              <span className={user.oidc ? styles.badgeOn : styles.badgeOff}>
                {user.oidc ? t('settings.security.linked') : t('settings.security.notLinked')}
              </span>
            </>
          }
          help={user.oidc ? (hasPassword ? user.oidc.email : t('settings.security.unlinkNeedsPassword')) : undefined}
          control={
            user.oidc &&
            hasPassword && (
              <Button variant="secondary" onClick={() => setConfirming(true)}>
                {t('settings.security.unlink')}
              </Button>
            )
          }
        />
      )}
      <div aria-live="polite">
        {result && (
          <Notice tone={result === 'failed' ? 'danger' : 'success'}>
            {t(
              result === 'failed'
                ? 'settings.security.unlinkError'
                : result === 'unlinked'
                  ? 'settings.security.unlinked'
                  : 'settings.password.changed',
            )}
          </Notice>
        )}
      </div>
      <Dialog
        open={confirming}
        onClose={closeUnlink}
        title={t('settings.security.unlinkTitle')}
        icon="brand-google"
        actions={
          <>
            <Button variant="secondary" onClick={closeUnlink}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form={UNLINK_FORM_ID} danger loading={pending}>
              {t('settings.security.unlink')}
            </Button>
          </>
        }
      >
        <p>{t('settings.security.unlinkText')}</p>
        <form id={UNLINK_FORM_ID} noValidate onSubmit={(event) => void unlink(event)}>
          <PasswordField
            label={t('settings.security.unlinkPassword')}
            name="password"
            autoComplete="current-password"
            required
            error={passwordError}
          />
        </form>
      </Dialog>
    </SettingsCard>
  )
}
