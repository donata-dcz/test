import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { servicesApi } from '@/api/services'
import { simulatedServices } from '@/mocks/hybridCatalog'
import { renderApp } from '@/testing/renderApp'
import { server } from '@/testing/server'

afterEach(() => vi.unstubAllEnvs())

describe('FastAPI catalogue and health', () => {
  it('prefers server definitions, keeps missing connectors and does not invent an absent timer', async () => {
    vi.stubEnv('VITE_ENABLE_MOCKS', 'hybrid')
    const timer = simulatedServices('fr').find((item) => item.name === 'timer')!
    const remote = { ...timer, title: 'Horloge du serveur' }
    server.use(http.get('http://api.test/about.json', () => HttpResponse.json({ server: { services: [remote] } })))
    const {
      server: { services },
    } = await servicesApi.about()
    expect(services.filter((item) => item.name === 'timer')).toEqual([remote])
    expect(services.map((item) => item.name)).toContain('notion')
    server.use(http.get('http://api.test/about.json', () => HttpResponse.json({ server: { services: [] } })))
    expect((await servicesApi.about()).server.services.map((item) => item.name)).not.toContain('timer')
  })

  it('keeps workflows available on 503 and checks the database again on retry', async () => {
    server.use(
      http.get(
        'http://api.test/healthz',
        () => HttpResponse.json({ status: 'down', checks: { database: 'down' } }, { status: 503 }),
        { once: true },
      ),
    )
    renderApp('/workflows', { signedIn: true })
    await screen.findByText(/Serveur ou base de données indisponible/)
    expect(await screen.findByRole('link', { name: 'Factures Gmail vers Drive' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await waitFor(() => expect(screen.queryByText(/Serveur ou base de données indisponible/)).toBeNull())
  })

  it('allows retry when the catalogue is empty', async () => {
    server.use(
      http.get('http://api.test/about.json', () => HttpResponse.json({ server: { services: [] } }), { once: true }),
    )
    renderApp('/services', { signedIn: true })
    await screen.findByText('Aucun service disponible pour le moment.')
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByRole('button', { name: 'Voir les actions de Minuteur' })).toBeInTheDocument()
  })
})
