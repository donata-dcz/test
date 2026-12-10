import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import {
  applyTheme,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
  systemPrefersDark,
  watchSystemTheme,
  type ThemePreference,
} from './theme'
import { ThemeContext } from './themeContext'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readThemePreference)
  const [prefersDark, setPrefersDark] = useState(systemPrefersDark)

  useEffect(() => watchSystemTheme(setPrefersDark), [])

  const theme = resolveTheme(preference, prefersDark)

  useLayoutEffect(() => applyTheme(theme), [theme])

  const value = useMemo(
    () => ({
      preference,
      theme,
      setPreference: (next: ThemePreference) => {
        saveThemePreference(next)
        setPreferenceState(next)
      },
    }),
    [preference, theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
