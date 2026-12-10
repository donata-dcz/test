import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AuthProvider } from '@/features/auth'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { describe, expect, it } from 'vitest'
import en from '@/i18n/locales/en.json'
import fr from '@/i18n/locales/fr.json'
import { expectNoAxeViolations } from '@/testing/axe'
import App from './App'

const keysOf = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null ? keysOf(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  )

const renderApp = () =>
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('App', () => {
  it('sends a visitor to the login page and sets the tab title', async () => {
    renderApp()
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Connexion, AREA'))
  })

  it('has the same translation keys in English and French', () => {
    expect(keysOf(fr).sort()).toEqual(keysOf(en).sort())
  })

  it('has no automatic accessibility violation', async () => {
    const { container } = renderApp()
    await screen.findByRole('heading', { level: 1, name: 'Connexion' })
    await expectNoAxeViolations(container)
  })
})
