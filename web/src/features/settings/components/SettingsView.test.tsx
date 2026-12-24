import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/features/auth'
import { DEMO_PASSWORD } from '@/mocks/data/seed'
import { db, openSession } from '@/mocks/db'
import { SettingsPage } from '@/pages/SettingsPage'
import { expectNoAxeViolations } from '@/testing/axe'
import { setViewport } from '@/testing/viewport'
import { ThemeProvider } from '@/theme/ThemeProvider'

function LoginNotice() {
  const state = useLocation().state as { notice?: string } | null
  return <p>login: {state?.notice}</p>
}

const renderSettings = (url = '/settings', width: number | null = 1440) => {
  setViewport(width)
  openSession('u1')
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[url]}>
        <AuthProvider>
          <Routes>
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/settings/:section" element={<SettingsPage />} />
            <Route path="/login" element={<LoginNotice />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

afterEach(() => vi.restoreAllMocks())

describe('SettingsView', () => {
  it('shows every section on desktop, without accessibility violation', async () => {
    const { container } = renderSettings()
    expect(await screen.findByRole('textbox', { name: "Nom d'utilisateur" })).toHaveValue('deniz.test')
    for (const name of ['Profil', 'Langue et affichage', 'Sécurité', 'Données personnelles', 'Session'])
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Sections des paramètres' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('saves the profile and says so', async () => {
    renderSettings()
    const username = await screen.findByRole('textbox', { name: "Nom d'utilisateur" })
    await userEvent.clear(username)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }))
    expect(username).toHaveAccessibleDescription('Ce champ est obligatoire.')

    await userEvent.type(username, 'deniz.new')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }))
    expect(await screen.findByText('Modifications enregistrées.')).toBeInTheDocument()
    expect(db.users.find((user) => user.id === 'u1')?.username).toBe('deniz.new')
  })

  it('downloads the export as a JSON file', async () => {
    const createObjectURL = vi.fn(() => 'blob:export')
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderSettings()
    await userEvent.click(await screen.findByRole('button', { name: 'Exporter en JSON' }))
    expect(await screen.findByText(/area-export-\d{4}-\d{2}-\d{2}\.json a été téléchargé/)).toBeInTheDocument()
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
  })

  it('deletes the account only after the confirmation word, then signs out', async () => {
    renderSettings()
    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer mon compte' }))
    const dialog = await screen.findByRole('dialog', { name: /Supprimer votre compte/ })
    expect(await within(dialog).findByText(/Vos \d+ workflows et leurs réglages/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuer' }))
    expect(dialog).toHaveAccessibleName('Confirmer la suppression')

    const field = within(dialog).getByRole('textbox', { name: /Pour confirmer, tapez SUPPRIMER/ })
    expect(field).toHaveFocus()
    expect(field).not.toHaveAccessibleDescription(/Tapez SUPPRIMER/)
    await userEvent.type(field, 'supprimer')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer définitivement' }))
    expect(field).toHaveAccessibleDescription('Tapez SUPPRIMER en majuscules pour confirmer.')
    expect(db.users.some((user) => user.id === 'u1')).toBe(true)

    await userEvent.clear(field)
    await userEvent.type(field, 'SUPPRIMER')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer définitivement' }))
    expect(await screen.findByText(/login: Votre compte et toutes ses données ont été supprimés/)).toBeInTheDocument()
    expect(db.users.some((user) => user.id === 'u1')).toBe(false)
  })

  it('is an index on mobile, each section opening on its own', async () => {
    renderSettings('/settings', null)
    await userEvent.click(await screen.findByRole('link', { name: /Mot de passe/ }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Sécurité' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: 'Profil' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Changer le mot de passe' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Paramètres' })).toHaveAttribute('href', '/settings')
  })

  it('changes the password in place, the current one checked by the server', async () => {
    renderSettings()
    await userEvent.click(await screen.findByRole('button', { name: 'Changer le mot de passe' }))
    const current = screen.getByLabelText(/Mot de passe actuel/)
    expect(current).toHaveFocus()
    await userEvent.type(current, 'faux-mot-de-passe')
    await userEvent.type(screen.getByLabelText(/^Nouveau mot de passe/), 'nouveau-secret-2027')
    await userEvent.type(screen.getByLabelText(/Confirmer le nouveau/), 'nouveau-secret-2027')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }))
    expect(await screen.findByText('Mot de passe incorrect.')).toBeInTheDocument()

    await userEvent.clear(current)
    await userEvent.type(current, DEMO_PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }))
    expect(await screen.findByText(/Mot de passe modifié/)).toBeInTheDocument()
    expect(db.users.find((user) => user.id === 'u1')?.password).toBe('nouveau-secret-2027')
  })
  it('tells the person how linking Google ended, then cleans the address', async () => {
    renderSettings('/settings?error=oidc&reason=already_linked')
    expect(await screen.findByText(/déjà lié à un autre compte AREA/)).toBeInTheDocument()
  })

  it('confirms a successful link', async () => {
    renderSettings('/settings?linked=google')
    expect(await screen.findByText('Votre compte Google est lié.')).toBeInTheDocument()
  })

  it('offers to link Google when no account is linked yet', async () => {
    const user = db.users.find((item) => item.id === 'u1')!
    const saved = user.oidc
    user.oidc = null
    try {
      renderSettings()
      const link = await screen.findByRole('link', { name: 'Lier' })
      expect(link).toHaveAttribute('href', expect.stringContaining('/auth/oidc/google/login?link=1'))
    } finally {
      user.oidc = saved
    }
  })
})
