import { useTranslation } from 'react-i18next'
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

  async function save(preferences: { language?: Language; theme?: ThemePreference }) {
    // Langue et thème sont déjà gardés dans ce navigateur : si le serveur ne
    // peut pas les enregistrer, ce n'est pas bloquant.
    try {
      updateUser(await settingsApi.update({ preferences }))
    } catch {
      /* conservé localement */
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
    </SettingsCard>
  )
}
