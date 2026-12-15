import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Notice } from '@/components/ui/Notice'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useAuth } from '@/features/auth'
import { useTheme } from '@/hooks/useTheme'
import { LANGUAGES, type Language } from '@/i18n'
import type { ThemePreference } from '@/theme/theme'
import { settingsApi } from '@/api/settings'
import { SettingRow, SettingsCard } from './SettingsCard'

const THEMES: ThemePreference[] = ['light', 'dark', 'system']

export function DisplaySection() {
  const { t, i18n } = useTranslation()
  const { updateUser } = useAuth()
  const { preference, setPreference } = useTheme()
  const [failed, setFailed] = useState(false)

  async function save(preferences: { language?: Language; theme?: ThemePreference }) {
    setFailed(false)
    try {
      updateUser(await settingsApi.update({ preferences }))
    } catch {
      setFailed(true)
    }
  }

  return (
    <SettingsCard section="display" title={t('settings.display.title')} icon="sun">
      <SettingRow
        label={t('settings.display.language')}
        help={t('settings.display.languageHelp')}
        control={
          <SegmentedControl
            label={t('settings.display.language')}
            value={i18n.language as Language}
            options={LANGUAGES.map((value) => ({ value, label: t(`language.${value}`) }))}
            onChange={(language) => {
              void i18n.changeLanguage(language)
              void save({ language })
            }}
          />
        }
      />
      <SettingRow
        label={t('settings.display.theme')}
        help={t('settings.display.themeHelp')}
        control={
          <SegmentedControl
            label={t('settings.display.theme')}
            value={preference}
            options={THEMES.map((value) => ({ value, label: t(`settings.display.themes.${value}`) }))}
            onChange={(theme) => {
              setPreference(theme)
              void save({ theme })
            }}
          />
        }
      />
      {failed && (
        <Notice tone="danger" live="assertive">
          {t('settings.saveError')}
        </Notice>
      )}
    </SettingsCard>
  )
}
