import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Checkbox } from '.'

describe('Checkbox', () => {
  it('toggles from its label and is unchecked by default', async () => {
    const { container } = render(<Checkbox label="Rester connecté" />)
    const box = screen.getByRole('checkbox', { name: 'Rester connecté' })
    expect(box).not.toBeChecked()
    await userEvent.click(screen.getByText('Rester connecté'))
    expect(box).toBeChecked()
    await expectNoAxeViolations(container)
  })

  it('toggles with the keyboard', async () => {
    render(<Checkbox label="J'accepte les conditions" required />)
    await userEvent.tab()
    await userEvent.keyboard(' ')
    expect(screen.getByRole('checkbox')).toBeChecked()
  })
})
