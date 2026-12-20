import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { servicesApi } from '@/api/services'
import { db } from '@/mocks/db'
import { renderApp } from '@/testing/renderApp'
import { server } from '@/testing/server'

const buildRssToNotion = async (name: string) => {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Nom du workflow' }, { timeout: 5000 }), name)
  await userEvent.click(screen.getByRole('button', { name: 'Choisir un évènement' }))
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'RSS et HTTP' }))
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Nouvel article publié/ }))
  await userEvent.type(screen.getByRole('textbox', { name: 'Adresse du flux' }), 'https://blog.area.dev/rss')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une réaction' }))
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Notion' }))
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Créer une page/ }))
  await userEvent.type(screen.getByRole('textbox', { name: 'Base' }), 'Veille')
  await userEvent.click(screen.getByRole('textbox', { name: 'Titre de la page' }))
  await userEvent.click(screen.getByRole('button', { name: 'Insérer trigger.title' }))
}

describe('Workflow and service journeys', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('creates a workflow, finds it in the list, then disables it', async () => {
    const { router } = renderApp('/workflows', { signedIn: true })
    await userEvent.click(await screen.findByRole('link', { name: 'Nouveau workflow' }))
    await buildRssToNotion('Veille vers Notion')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    const created = await waitFor(() => {
      const workflow = db.accounts.u1.workflows.find((item) => item.name === 'Veille vers Notion')
      expect(router.state.location.pathname).toBe('/workflows')
      return workflow
    })
    expect(created?.reactions[0].params.title).toBe('{{ trigger.title }}')

    await act(() => vi.dynamicImportSettled())
    expect(await screen.findByText('Le workflow « Veille vers Notion » a été créé.')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Veille vers Notion' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: 'Activer Veille vers Notion' }))
    expect(await screen.findByText('Veille vers Notion est désactivé.')).toBeInTheDocument()
    expect(db.accounts.u1.workflows.find((workflow) => workflow.id === created?.id)?.enabled).toBe(false)
  })

  it('keeps the work on screen when the server cannot save it', async () => {
    server.use(
      http.post('http://api.test/workflows', () => HttpResponse.json({ detail: 'Unavailable' }, { status: 503 })),
    )
    const { router } = renderApp('/workflows/new', { signedIn: true })
    await buildRssToNotion('Veille vers Notion')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(
      await screen.findByText("L'enregistrement n'a pas abouti. Réessayez.", {}, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/workflows/new')
    expect(screen.getByRole('heading', { level: 1, name: 'Veille vers Notion' })).toBeInTheDocument()
    expect(db.accounts.u1.workflows).toHaveLength(5)
  })

  it('reconnects a service through the OAuth2 consent and comes back to Services', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    const { router } = renderApp('/services', { signedIn: true })
    await userEvent.click(await screen.findByRole('button', { name: 'Reconnecter GitHub' }))
    const consent = new URL(assign.mock.calls[0][0] as string)
    expect(consent.pathname).toBe('/oauth/github/callback')

    vi.unstubAllGlobals()
    await act(() => router.navigate(consent.pathname + consent.search))
    expect(await screen.findByText('GitHub est connecté.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/services')
    expect(db.accounts.u1.connections.find((connection) => connection.service === 'github')?.status).toBe('connected')
  })

  it('explains a refused consent and records no access', async () => {
    const before = structuredClone(db.accounts.u1.connections)
    renderApp('/oauth/github/callback?error=access_denied&state=s-1', { signedIn: true })
    expect(await screen.findByRole('heading', { name: 'Accès à GitHub refusé' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
    expect(db.accounts.u1.connections).toEqual(before)
  })

  it('ignores a late consent URL after leaving services', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    let resolveConsent!: (result: { authorization_url: string }) => void
    const response = new Promise<{ authorization_url: string }>((resolve) => {
      resolveConsent = resolve
    })
    const connect = vi.spyOn(servicesApi, 'connect').mockReturnValueOnce(response)
    try {
      const { router } = renderApp('/services', { signedIn: true })
      await userEvent.click(await screen.findByRole('button', { name: 'Reconnecter GitHub' }))
      await act(() => router.navigate('/settings'))
      await screen.findByRole('heading', { level: 1, name: 'Paramètres' })
      await act(async () => resolveConsent({ authorization_url: 'https://example.test/consent' }))
      expect(connect.mock.calls[0][1]?.aborted).toBe(true)
      expect(assign).not.toHaveBeenCalled()
    } finally {
      connect.mockRestore()
    }
  })
})
