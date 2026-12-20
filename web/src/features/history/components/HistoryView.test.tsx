import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { db, openSession } from '@/mocks/db'
import { expectNoAxeViolations } from '@/testing/axe'
import { setViewport } from '@/testing/viewport'
import { HistoryView } from './HistoryView'
import { RunDetailView } from './RunDetailView'

function Url() {
  const location = useLocation()
  return <output data-testid="url">{location.search}</output>
}

const renderAt = (url = '/history') => {
  setViewport(1440)
  openSession('u1')
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/history" element={<HistoryView />} />
      </Routes>
      <Url />
    </MemoryRouter>,
  )
}

const table = () => screen.getByRole('table', { name: 'Exécutions' })

describe('HistoryView', () => {
  it('lists the most recent runs first, a page at a time, without accessibility violation', async () => {
    const { container } = renderAt()
    await screen.findByRole('table', { name: 'Exécutions' })
    const rows = within(table()).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(8)
    expect(within(rows[0]).getByRole('link', { name: /Voir l'exécution\s?#1842/ })).toHaveAttribute(
      'href',
      '/history/r1842',
    )
    await expectNoAxeViolations(container)

    await userEvent.click(screen.getByRole('button', { name: 'Suivant' }))
    expect(await screen.findByRole('link', { name: /Voir l'exécution\s?#1834/ })).toBeInTheDocument()
    expect(screen.getByTestId('url')).toHaveTextContent('page=2')
  })

  it('keeps the filters in the address', async () => {
    renderAt()
    await screen.findByRole('table', { name: 'Exécutions' })
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Statut' }), 'failed')
    expect(screen.getByTestId('url')).toHaveTextContent('status=failed')
    await screen.findAllByRole('link', { name: /Voir l'exécution/ })
    for (const row of within(table()).getAllByRole('row').slice(1))
      expect(within(row).getByText('Échec')).toBeInTheDocument()
  })

  it('filters on one workflow and lets the user remove that filter', async () => {
    renderAt('/history?workflow=w3')
    expect(await screen.findByText('Workflow : Veille RSS hebdomadaire')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retirer le filtre sur Veille RSS hebdomadaire' }))
    expect(screen.getByTestId('url')).toBeEmptyDOMElement()
  })

  it('says when nothing has run yet', async () => {
    db.accounts.u1.runs = []
    renderAt()
    expect(await screen.findByRole('heading', { name: "Aucune exécution pour l'instant" })).toBeInTheDocument()
  })
})

describe('RunDetailView', () => {
  it('shows the steps, the data they received and why the run failed', async () => {
    const failed = db.accounts.u1.runs.find((run) => run.status === 'failed')!
    setViewport(1440)
    openSession('u1')
    const { container } = render(
      <MemoryRouter>
        <RunDetailView runId={failed.id} />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: new RegExp(`Exécution n°${failed.number}`) }),
    ).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Valeurs publiées, trigger' })).toBeInTheDocument()
    expect(screen.getByText(/429 Too Many Requests/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: "Ce qui s'est passé" })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('explains that a run is no longer kept', async () => {
    openSession('u1')
    render(
      <MemoryRouter>
        <RunDetailView runId="r1" />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole('heading', { name: "Cette exécution n'existe pas ou n'est plus conservée." }),
    ).toBeInTheDocument()
  })
})
