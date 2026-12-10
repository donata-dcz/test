import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Notice } from '.'

describe('Notice', () => {
  it('announces an error when asked', async () => {
    const { container } = render(
      <Notice tone="danger" live="assertive">
        Le serveur ne répond pas.
      </Notice>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Le serveur ne répond pas.')
    await expectNoAxeViolations(container)
  })

  it('stays silent for static information', () => {
    render(<Notice tone="warning">Aucun compte n'est connecté.</Notice>)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })
})
