import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Menu } from '.'

describe('Menu', () => {
  it('opens with the keyboard, moves with arrows and closes with Escape', async () => {
    const onDelete = vi.fn()
    const { container } = render(
      <MemoryRouter>
        <Menu
          label="Plus d'actions pour Veille RSS"
          items={[
            { label: 'Modifier', to: '/workflows/w3/edit' },
            { label: 'Supprimer', onSelect: onDelete, danger: true },
          ]}
        />
      </MemoryRouter>,
    )
    const button = screen.getByRole('button', { name: "Plus d'actions pour Veille RSS" })
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menuitem', { name: 'Modifier' })).toHaveFocus()
    await expectNoAxeViolations(container)

    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Supprimer' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(button).toHaveFocus()

    await userEvent.click(button)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
    expect(onDelete).toHaveBeenCalledOnce()
  })
})
