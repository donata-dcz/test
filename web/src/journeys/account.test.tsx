import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { db } from '@/mocks/db'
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
    expect(await screen.findByRole('heading', { level: 1, name: 'Mes workflows' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workflows')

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
})
