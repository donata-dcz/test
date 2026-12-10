import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { StatusBadge } from '.'

describe('StatusBadge', () => {
  it('always shows its status as text', async () => {
    const { container } = render(<StatusBadge tone="danger" label="Échec" />)
    expect(screen.getByText('Échec')).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })
})
