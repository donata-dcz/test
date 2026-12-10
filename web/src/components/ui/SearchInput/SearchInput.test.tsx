import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { SearchInput } from '.'

describe('SearchInput', () => {
  it('has an accessible name distinct from its placeholder', async () => {
    const { container } = render(
      <SearchInput label="Rechercher un workflow" placeholder="Rechercher par nom ou par service" />,
    )
    expect(screen.getByRole('searchbox', { name: 'Rechercher un workflow' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })
})
