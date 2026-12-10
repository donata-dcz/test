import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Button } from '../Button'
import { EmptyState } from '.'

describe('EmptyState', () => {
  it('shows a heading, a sentence and its actions', async () => {
    const { container } = render(
      <EmptyState
        icon="git-branch"
        title="Créez votre premier workflow"
        description="Un workflow relie un évènement à une ou plusieurs actions."
        actions={<Button icon="plus">Créer un workflow</Button>}
      />,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Créez votre premier workflow' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Créer un workflow' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })
})
