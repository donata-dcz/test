import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { db, openSession } from '@/mocks/db'
import { expectNoAxeViolations } from '@/testing/axe'
import { setViewport } from '@/testing/viewport'
import { ServicesView } from './ServicesView'

const renderView = (width: number | null = 1280) => {
  setViewport(width)
  openSession('u1')
  return render(
    <MemoryRouter>
      <ServicesView />
    </MemoryRouter>,
  )
}

afterEach(() => vi.unstubAllGlobals())

describe('ServicesView', () => {
  it('lists connected and other services from the catalogue, without accessibility violation', async () => {
    const { container } = renderView()
    const connected = await screen.findByRole('region', { name: 'Comptes connectés' })
    expect(within(connected).getByRole('heading', { name: 'GitHub' })).toBeInTheDocument()
    expect(within(connected).getByText('Accès expiré')).toBeInTheDocument()
    const others = screen.getByRole('region', { name: 'Autres services' })
    expect(within(others).getByRole('heading', { name: 'RSS et HTTP' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('shows the access given to a service', async () => {
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'Voir les accès de Google' }))
    const dialog = screen.getByRole('dialog', { name: 'Accès donnés à Google' })
    expect(within(dialog).getByText('gmail.readonly')).toBeInTheDocument()
    expect(within(dialog).getByText('Voir votre mot de passe Google')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: /Gérer sur Google/ })).toHaveAttribute(
      'href',
      'https://myaccount.google.com/permissions',
    )
  })

  it('disconnects a service after confirmation and lists the paused workflows', async () => {
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'Déconnecter GitHub' }))
    const dialog = screen.getByRole('dialog', { name: /^Déconnecter GitHub\s\?$/ })
    expect(within(dialog).getByText('Issues GitHub critiques')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Déconnecter GitHub' }))
    expect(await screen.findByText('GitHub est déconnecté.')).toBeInTheDocument()
    expect(db.accounts.u1.connections.some((item) => item.service === 'github')).toBe(false)
    expect(db.accounts.u1.workflows.find((item) => item.id === 'w4')?.enabled).toBe(false)
  })

  it('sends the browser to the consent page given by the server', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'Reconnecter GitHub' }))
    expect(assign).toHaveBeenCalledWith(expect.stringMatching(/\/oauth\/github\/callback\?code=mock-code&state=/))
  })

  it('shows one row per service with a single action on a phone', async () => {
    const { container } = renderView(null)
    expect(await screen.findByRole('button', { name: 'Gérer Discord' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reconnecter GitHub' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Gérer Discord' }))
    const dialog = screen.getByRole('dialog', { name: 'Accès donnés à Discord' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Déconnecter' }))
    expect(screen.getByRole('dialog', { name: /^Déconnecter Discord\s\?$/ })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('warns when no account is connected', async () => {
    db.accounts.u1.connections = []
    renderView()
    expect(await screen.findByText(/Aucun compte n'est connecté/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Connecter GitHub' })).toBeInTheDocument()
  })
})
