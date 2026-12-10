import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useTheme } from '@/hooks/useTheme'
import { resolveTheme, THEME_STORAGE_KEY } from './theme'
import { ThemeProvider } from './ThemeProvider'

function Probe() {
  const { preference, theme, setPreference } = useTheme()
  return (
    <>
      <p>{`${preference}:${theme}`}</p>
      <button type="button" onClick={() => setPreference('dark')}>
        dark
      </button>
      <button type="button" onClick={() => setPreference('system')}>
        system
      </button>
    </>
  )
}

describe('theme', () => {
  it('resolves the system preference', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
  })

  it('applies the theme on <html> and remembers an explicit choice only', () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    )
    expect(screen.getByText('system:light')).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('light')

    act(() => screen.getByRole('button', { name: 'dark' }).click())
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    act(() => screen.getByRole('button', { name: 'system' }).click())
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })
})
