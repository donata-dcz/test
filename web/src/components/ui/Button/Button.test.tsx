import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Button } from '.'

describe('Button', () => {
  it('is a real button that does not submit forms by default', async () => {
    const onClick = vi.fn()
    const { container } = render(<Button onClick={onClick}>Créer un workflow</Button>)
    const button = screen.getByRole('button', { name: 'Créer un workflow' })
    expect(button).toHaveAttribute('type', 'button')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    await expectNoAxeViolations(container)
  })

  it('blocks double submissions while loading', async () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Enregistrer
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Enregistrer' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('keeps an accessible name when it only shows its icon', async () => {
    const { container } = render(<Button icon="plus" iconOnly aria-label="Créer un workflow" />)
    expect(screen.getByRole('button', { name: 'Créer un workflow' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })
})
