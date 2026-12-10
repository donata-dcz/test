import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { DataTable, type DataTableColumn } from '.'

interface Workflow {
  id: string
  name: string
}

const columns: DataTableColumn<Workflow>[] = [
  { key: 'name', header: 'Nom', render: (row) => row.name },
  { key: 'menu', header: 'Actions', hideHeader: true, render: () => '...' },
]

describe('DataTable', () => {
  it('renders a captioned table with column headers and a card list for mobile', async () => {
    const { container } = render(
      <DataTable
        caption="Mes workflows"
        columns={columns}
        rows={[
          { id: '1', name: 'Factures Gmail vers Drive' },
          { id: '2', name: 'Veille RSS hebdomadaire' },
        ]}
        getRowKey={(row) => row.id}
        renderCard={(row) => <p>{row.name}</p>}
      />,
    )
    const table = screen.getByRole('table', { name: 'Mes workflows' })
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2)
    expect(within(table).getAllByRole('row')).toHaveLength(3)
    const cards = container.querySelector('ul')
    expect(cards).toHaveAttribute('aria-label', 'Mes workflows')
    expect(cards?.children).toHaveLength(2)
    await expectNoAxeViolations(container)
  })
})
