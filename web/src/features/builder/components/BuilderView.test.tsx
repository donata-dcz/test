import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { db, openSession } from '@/mocks/db'
import { expectNoAxeViolations } from '@/testing/axe'
import { server } from '@/testing/server'
import { setViewport } from '@/testing/viewport'
import { BuilderView } from './BuilderView'

async function pick(kind: 'trigger' | 'reaction', service: string, item: RegExp) {
  await userEvent.click(
    screen.getByRole('button', { name: kind === 'trigger' ? /Choisir un déclencheur/ : /Ajouter une réaction/ }),
  )
  const dialog = await screen.findByRole('dialog')
  await userEvent.click(within(dialog).getByRole('button', { name: service }))
  await userEvent.click(within(dialog).getByRole('button', { name: item }))
}

const renderAt = (url: string, width: number | null = 1440) => {
  setViewport(width)
  openSession('u1')
  const router = createMemoryRouter(
    [
      { path: '/workflows/new', element: <BuilderView /> },
      { path: '/workflows', element: <h1>Mes workflows</h1> },
    ],
    { initialEntries: [url] },
  )
  return { router, ...render(<RouterProvider router={router} />) }
}

describe('BuilderView', () => {
  it('builds a workflow from the catalogue and saves it', async () => {
    const { container } = renderAt('/workflows/new')
    await userEvent.type(await screen.findByRole('textbox', { name: 'Nom du workflow' }), 'Veille vers Notion')
    await pick('trigger', 'RSS et HTTP', /Nouvel article publié/)
    await userEvent.type(screen.getByRole('textbox', { name: 'Adresse du flux' }), 'https://blog.area.dev/rss')
    await pick('reaction', 'Notion', /Créer une page/)
    await userEvent.type(screen.getByRole('textbox', { name: 'Base' }), 'Veille')
    await userEvent.click(screen.getByRole('textbox', { name: 'Titre de la page' }))
    await userEvent.click(screen.getByRole('button', { name: 'Insérer trigger.title' }))
    expect(screen.getByRole('textbox', { name: 'Titre de la page' })).toHaveValue('{{ trigger.title }}')
    await expectNoAxeViolations(container)

    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    const created = db.accounts.u1.workflows[0]
    expect(created.name).toBe('Veille vers Notion')
    expect(created.reactions[0]).toMatchObject({ id: 'node_2', params: { title: '{{ trigger.title }}' } })
    expect(await screen.findByRole('heading', { name: 'Mes workflows' })).toBeInTheDocument()
  })

  it('explains the Timer range and clears the reaction warning when a step is added', async () => {
    renderAt('/workflows/new')
    await screen.findByRole('button', { name: /Choisir un déclencheur/ })
    await pick('trigger', 'Minuteur', /Toutes les N minutes/)
    expect(screen.getByPlaceholderText('Saisissez un nombre de minutes (1 au minimum)')).toHaveValue('')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(screen.getByText('Ajoutez au moins une réaction.')).toBeInTheDocument()
    await pick('reaction', 'Notion', /Créer une page/)
    expect(screen.queryByText('Ajoutez au moins une réaction.')).toBeNull()
  })

  it('refuses to save a key that no earlier step publishes', async () => {
    renderAt('/workflows/new')
    await userEvent.type(await screen.findByRole('textbox', { name: 'Nom du workflow' }), 'Test')
    await pick('trigger', 'RSS et HTTP', /Nouvel article publié/)
    await userEvent.type(screen.getByRole('textbox', { name: 'Adresse du flux' }), 'https://a.b/rss')
    await pick('reaction', 'Notion', /Créer une page/)
    await userEvent.type(screen.getByRole('textbox', { name: 'Base' }), 'Veille')
    await userEvent.type(screen.getByRole('textbox', { name: 'Titre de la page' }), '{{{{ trigger.author }}')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText(/corrigez les étapes signalées/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Titre de la page' })).toHaveAccessibleDescription(
      /\{\{ trigger\.author \}\} n'est publiée par aucune étape précédente/,
    )
    expect(db.accounts.u1.workflows).toHaveLength(5)
  })

  it('shows the validation errors sent back by the server on the step', async () => {
    server.use(
      http.put('http://api.test/workflows/:id', () =>
        HttpResponse.json(
          { detail: [{ loc: ['body', 'reactions', 0, 'params', 'channel'], msg: 'Ce salon est introuvable.' }] },
          { status: 422 },
        ),
      ),
    )
    setViewport(1440)
    openSession('u1')
    render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <BuilderView workflowId="w2" /> }])} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText(/Le serveur a refusé le workflow/)).toBeInTheDocument()
    const inspector = screen.getByRole('complementary', { name: 'Envoyer un message dans un salon' })
    expect(within(inspector).getByText('Ce salon est introuvable.')).toBeInTheDocument()
  })

  it('asks before leaving with unsaved changes', async () => {
    const { router } = renderAt('/workflows/new')
    await userEvent.type(await screen.findByRole('textbox', { name: 'Nom du workflow' }), 'Brouillon')
    await userEvent.click(screen.getByRole('link', { name: 'Mes workflows' }))
    const dialog = await screen.findByRole('dialog', { name: 'Quitter sans enregistrer ?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Rester' }))
    expect(router.state.location.pathname).toBe('/workflows/new')
    expect(screen.getByRole('textbox', { name: 'Nom du workflow' })).toHaveValue('Brouillon')

    await userEvent.click(screen.getByRole('link', { name: 'Mes workflows' }))
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Quitter sans enregistrer' }),
    )
    expect(await screen.findByRole('heading', { name: 'Mes workflows' })).toBeInTheDocument()
  })

  it('lists the steps without editing them on a phone', async () => {
    renderAt('/workflows/new', null)
    expect(screen.getByText('Création sur ordinateur')).toBeInTheDocument()
  })
})
