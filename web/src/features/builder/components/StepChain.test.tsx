import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { catalog as mockCatalog } from '@/mocks/data/catalog'
import { localize } from '@/mocks/data/localize'
import { seedWorkflows } from '@/mocks/data/seed'
import type { CatalogService } from '@/features/services/types'
import { initialState } from '../builderState'
import { StepChain } from './StepChain'

const catalog = localize(mockCatalog, 'fr') as unknown as CatalogService[]

describe('StepChain', () => {
  it('numbers steps in run order, not by their id, each branch going on after the condition', () => {
    const state = initialState(seedWorkflows().find((item) => item.id === 'w2'))
    render(<StepChain state={state} catalog={catalog} errors={{}} onSelect={() => {}} onTarget={() => {}} />)
    const numbers = screen.getAllByRole('button', { name: /^Modifier l'étape/ }).map((button) =>
      /^Modifier l'étape (\d+)(Déclencheur|Réaction|Condition)/
        .exec(button.textContent ?? '')
        ?.slice(1)
        .join(' '),
    )
    expect(numbers).toEqual([
      '1 Déclencheur',
      '2 Réaction',
      '3 Réaction',
      '4 Condition',
      '5 Réaction',
      '6 Réaction',
      '5 Réaction',
    ])
  })
})
