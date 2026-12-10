import { useTranslation } from 'react-i18next'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useTheme } from '@/hooks/useTheme'
import { LANGUAGES, type Language } from '@/i18n'
import type { ThemePreference } from '@/theme/theme'
import { cx } from '@/utils/cx'
import { smoothly } from '@/utils/smoothly'
import styles from './PreferenceSwitch.module.css'

interface PreferenceSwitchProps {
  onSave?: (preferences: { language?: Language; theme?: ThemePreference }) => void
  className?: string
}

export function PreferenceSwitch({ onSave, className }: PreferenceSwitchProps) {
  const { t, i18n } = useTranslation()
  const { theme, setPreference } = useTheme()
  return (
    <div className={cx(styles.capsule, className)}>
      <SegmentedControl
        bare
        size="compact"
        label={t('language.label')}
        value={i18n.language as Language}
        options={LANGUAGES.map((language) => ({
          value: language,
          label: language.toUpperCase(),
          lang: language,
        }))}
        onChange={(language) => {
          smoothly(() => void i18n.changeLanguage(language))
          onSave?.({ language })
        }}
      />
      <span className={styles.divider} aria-hidden="true" />
      <SegmentedControl
        bare
        size="compact"
        label={t('settings.display.theme')}
        value={theme}
        options={[
          { value: 'light', label: t('settings.display.themes.light'), icon: 'sun', iconOnly: true },
          { value: 'dark', label: t('settings.display.themes.dark'), icon: 'moon', iconOnly: true },
        ]}
        onChange={(next) => {
          smoothly(() => setPreference(next))
          onSave?.({ theme: next })
        }}
      />
    </div>
  )
}
