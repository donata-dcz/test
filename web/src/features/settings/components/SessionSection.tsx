import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth'
import { formatDate } from '@/utils/format'
import { SettingRow, SettingsCard } from './SettingsCard'
import styles from './Settings.module.css'

export function SessionSection() {
  const { t, i18n } = useTranslation()
  const { user, signOut } = useAuth()
  const [pending, setPending] = useState(false)
  if (!user) return null
  return (
    <SettingsCard section="session" title={t('settings.session.title')} icon="logout">
      <SettingRow
        label={t('settings.session.current')}
        help={t('settings.session.since', {
          agent: user.session.user_agent,
          date: formatDate(user.session.started_at, i18n.language),
        })}
        control={
          <Button
            icon="logout"
            loading={pending}
            onClick={() => {
              setPending(true)
              void signOut()
            }}
          >
            {t('settings.session.logout')}
          </Button>
        }
      />
      <p className={styles.version}>{t('settings.session.version', { version: __APP_VERSION__ })}</p>
    </SettingsCard>
  )
}
