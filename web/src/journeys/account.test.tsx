import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { settingsApi } from '@/api/settings'
import { server } from '@/testing/server'
import { describe, expect, it, vi } from 'vitest'
import { closeSession, db } from '@/mocks/db'
import { expectNoAxeViolations } from '@/testing/axe'
import { renderApp } from '@/testing/renderApp'

const signIn = async (email: string, password: string) => {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Email' }), email)
  await userEvent.type(screen.getByLabelText(/^Mot de passe/), password)
  await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
}

describe('Account journey', () => {
  it('signs up, signs in, then signs out and forgets the session', async () => {
    const { router } = renderApp('/register')
    await userEvent.type(await screen.findByRole('textbox', { name: "Nom d'utilisateur" }), 'camille')
    await userEvent.type(screen.getByRole('textbox', { name: 'Email' }), 'Camille@Exemple.fr')
    await userEvent.type(screen.getByLabelText(/^Mot de passe/), 'Automatise-2026!')
    await userEvent.type(screen.getByLabelText(/^Confirmer le mot de passe/), 'Automatise-2026!')
    await userEvent.click(screen.getByRole('checkbox', { name: /J'accepte les conditions d'utilisation/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Vérifiez votre boîte mail' })).toBeInTheDocument()
    expect(db.users.some((user) => user.email === 'camille@exemple.fr')).toBe(true)

    await act(() => router.navigate('/login'))
    await signIn('camille@exemple.fr', 'Automatise-2026!')
    await act(() => vi.dynamicImportSettled())
    expect(await screen.findByRole('heading', { level: 1, name: 'Mes workflows' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workflows')
    expect(await screen.findByText('Créez votre premier workflow')).toBeInTheDocument()
    expect(await settingsApi.summary()).toMatchObject({ workflows: 0, runs: 0, services: [] })
    expect(await settingsApi.exportData()).toMatchObject({ workflows: [], runs: [] })
    expect(db.accounts.u1.workflows).toHaveLength(5)

    await userEvent.click(screen.getByRole('button', { name: 'CA, compte de camille' }))
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument()
    expect(sessionStorage.getItem('area.mock.session')).toBeNull()
  })

  it('refuses a weak password and an address already in use', async () => {
    renderApp('/register')
    await userEvent.type(await screen.findByRole('textbox', { name: "Nom d'utilisateur" }), 'autre')
    await userEvent.type(screen.getByRole('textbox', { name: 'Email' }), 'deniz.test@epitech.eu')
    await userEvent.type(screen.getByLabelText(/^Mot de passe/), 'court')
    await userEvent.type(screen.getByLabelText(/^Confirmer le mot de passe/), 'court')
    await userEvent.click(screen.getByRole('checkbox', { name: /J'accepte les conditions d'utilisation/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(screen.getByLabelText(/^Mot de passe/)).toHaveAccessibleDescription(/au moins 12 caractères/)

    await userEvent.clear(screen.getByLabelText(/^Mot de passe/))
    await userEvent.type(screen.getByLabelText(/^Mot de passe/), 'Automatise-2026!')
    await userEvent.clear(screen.getByLabelText(/^Confirmer le mot de passe/))
    await userEvent.type(screen.getByLabelText(/^Confirmer le mot de passe/), 'Automatise-2026!')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(await screen.findByText("Ce nom d'utilisateur ou cet email est déjà utilisé.")).toBeInTheDocument()
    expect(db.users).toHaveLength(1)
  })

  it('says when the password is wrong, then blocks after five failures and shows the wait', async () => {
    const { container } = renderApp('/login')
    await signIn('deniz.test@epitech.eu', 'mauvais')
    expect(await screen.findByText('Email ou mot de passe incorrect.')).toBeInTheDocument()

    for (let attempt = 2; attempt <= 5; attempt += 1) {
      await userEvent.clear(screen.getByLabelText(/^Mot de passe/))
      await userEvent.type(screen.getByLabelText(/^Mot de passe/), 'mauvais')
      await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    }
    expect(await screen.findByText(/Trop de tentatives\. Réessayez dans \d+ s\./)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Mes workflows' })).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('sends a visitor who opens a private page to the sign-in page', async () => {
    const { router } = renderApp('/settings')
    expect(await screen.findByRole('heading', { level: 1, name: 'Connexion' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    const main = screen.getByRole('main')
    expect(within(main).queryByText('deniz.test@epitech.eu')).toBeNull()
  })

  it('keeps the original private destination through sign-in', async () => {
    const { router } = renderApp('/settings/session?tab=account#details')
    await signIn('deniz.test@epitech.eu', 'motdepasse2026')
    await screen.findByRole('heading', { level: 1, name: 'Paramètres' })
    expect(router.state.location).toMatchObject({
      pathname: '/settings/session',
      search: '?tab=account',
      hash: '#details',
    })
  })

  it('keeps the expiry message visible and returns to the requested page after login', async () => {
    const { router } = renderApp('/settings', { signedIn: true })
    await screen.findByRole('heading', { level: 1, name: 'Paramètres' })
    closeSession()
    await act(() => router.navigate('/services'))
    await screen.findByRole('heading', { name: 'Votre session a expiré' })
    expect(router.state.location.pathname).toBe('/session-expired')
    await userEvent.click(screen.getByRole('link', { name: 'Se reconnecter' }))
    await signIn('deniz.test@epitech.eu', 'motdepasse2026')
    await screen.findByRole('heading', { level: 1, name: 'Services' })
    expect(router.state.location.pathname).toBe('/services')
  })

  it('sends one logout request on double-click and allows retry after network failure', async () => {
    let calls = 0
    server.use(
      http.post('http://api.test/auth/logout', () => {
        calls++
        return HttpResponse.error()
      }),
    )
    const { router } = renderApp('/settings', { signedIn: true })
    await userEvent.click(await screen.findByRole('button', { name: 'DT, compte de deniz.test' }))
    await userEvent.dblClick(screen.getAllByRole('button', { name: 'Se déconnecter' })[0])
    await screen.findByRole('heading', { name: 'Déconnexion non confirmée' })
    expect(calls).toBe(1)
    expect(router.state.location.pathname).toBe('/settings')
    expect(screen.queryByText('deniz.test@epitech.eu')).toBeNull()
    server.resetHandlers()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await screen.findByRole('heading', { name: 'Connexion' })
    expect(sessionStorage.getItem('area.mock.session')).toBeNull()
    expect(router.state.location.state).toBeNull()
  })
})
