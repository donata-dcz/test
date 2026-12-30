import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth'
import { formatDate } from '@/utils/format'
import { useServerVersion } from '../useServerVersion'
import { SettingRow, SettingsCard } from './SettingsCard'
import styles from './Settings.module.css'

export function SessionSection() {
  const { t, i18n } = useTranslation()
  const { user, signOut } = useAuth()
  const version = useServerVersion()
  if (!user) return null
  return (
    <SettingsCard section="session" title={t('settings.session.title')}>
      <SettingRow
        label={t('settings.session.current')}
        help={t('settings.session.since', {
          agent: user.session.user_agent,
          date: formatDate(user.session.started_at, i18n.language),
        })}
        control={
          <Button icon="logout" onClick={() => void signOut()}>
            {t('settings.session.logout')}
          </Button>
        }
      />
      <p className={styles.version}>{t('settings.session.version', { version })}</p>
    </SettingsCard>
  )
}
