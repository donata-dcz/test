import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { db, openSession } from '@/mocks/db'
import { expectNoAxeViolations } from '@/testing/axe'
import { WorkflowsView } from './WorkflowsView'

const renderView = () => {
  openSession('u1')
  return render(
    <MemoryRouter>
      <WorkflowsView />
    </MemoryRouter>,
  )
}

const table = () => screen.getByRole('table', { name: 'Tous les workflows' })
const rows = () => within(table()).getAllByRole('row').slice(1)

describe('WorkflowsView', () => {
  it('lists the workflows with their last run, without accessibility violation', async () => {
    const { container } = renderView()
    expect(await screen.findByRole('link', { name: 'Factures Gmail vers Drive' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Actifs' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'En échec' })).toBeInTheDocument()
    expect(within(table()).getAllByText('Inactif')).toHaveLength(3)
    await expectNoAxeViolations(container)
  })

  it('links the last run to filtered history and keeps only settings and edit in the menu', async () => {
    renderView()
    const history = await screen.findByRole('link', { name: /Historique de Factures Gmail vers Drive/ })
    expect(history).toHaveAttribute('href', '/history?workflow=w1')
    await userEvent.click(screen.getByRole('button', { name: /Plus d.actions pour Factures/ }))
    expect(screen.getAllByRole('menuitem')).toHaveLength(2)
    expect(screen.getByRole('menuitem', { name: 'Modifier' })).toHaveAttribute('href', '/workflows/w1/edit')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Paramètres' }))
    const name = screen.getByRole('textbox', { name: 'Nom du workflow' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Factures QA')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByRole('link', { name: 'Factures QA' })).toBeInTheDocument()
  })

  it('disables a workflow and says so', async () => {
    renderView()
    const toggle = await screen.findByRole('switch', { name: 'Activer Factures Gmail vers Drive' })
    await userEvent.click(toggle)
    expect(await screen.findByText('Factures Gmail vers Drive est désactivé.')).toBeInTheDocument()
    expect(toggle).not.toBeChecked()
    expect(db.accounts.u1.workflows.find((item) => item.id === 'w1')?.enabled).toBe(false)
  })

  it('deletes a workflow only after confirmation', async () => {
    renderView()
    await screen.findByRole('link', { name: 'Veille RSS hebdomadaire' })
    await userEvent.click(screen.getByRole('button', { name: /Veille RSS hebdomadaire/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Paramètres' }))
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer le workflow' }))
    const dialog = screen.getByRole('dialog', { name: /^Supprimer «\sVeille RSS hebdomadaire\s»\s\?$/ })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }))
    expect(db.accounts.u1.workflows).toHaveLength(5)

    await userEvent.click(screen.getByRole('button', { name: /Veille RSS hebdomadaire/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Paramètres' }))
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer le workflow' }))
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer le workflow' }))
    expect(await screen.findByText('Veille RSS hebdomadaire a été supprimé.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Veille RSS hebdomadaire' })).toBeNull()
    expect(db.accounts.u1.workflows).toHaveLength(4)
  })

  it('filters by name or service and offers to clear a search without result', async () => {
    renderView()
    await screen.findByRole('link', { name: 'Factures Gmail vers Drive' })
    const search = screen.getByRole('searchbox', { name: 'Rechercher un workflow' })
    await userEvent.type(search, 'notion')
    expect(rows()).toHaveLength(2)
    await userEvent.clear(search)
    await userEvent.type(search, 'zzz')
    expect(screen.getByText('Aucun workflow ne correspond à « zzz ».')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }))
    await waitFor(() => expect(rows()).toHaveLength(5))
  })

  it('shows a single call to create a workflow when there is none', async () => {
    db.accounts.u1.workflows = []
    renderView()
    expect(await screen.findByRole('heading', { name: 'Créez votre premier workflow' })).toBeInTheDocument()
  })
})
