import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Switch } from '.'

function Controlled() {
  const [on, setOn] = useState(true)
  return <Switch checked={on} onChange={setOn} label="Activer Veille RSS hebdomadaire" />
}

describe('Switch', () => {
  it('exposes its state as a switch and toggles', async () => {
    const { container } = render(<Controlled />)
    const toggle = screen.getByRole('switch', { name: 'Activer Veille RSS hebdomadaire' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await expectNoAxeViolations(container)
  })
})
