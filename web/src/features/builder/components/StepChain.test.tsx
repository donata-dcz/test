import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { catalog as mockCatalog } from '@/mocks/data/catalog'
import { localize } from '@/mocks/data/localize'
import { seedWorkflows } from '@/mocks/data/seed'
import type { CatalogService } from '@/features/services/types'
import { initialState } from '../builderState'
import { StepChain } from './StepChain'

const catalog = localize(mockCatalog, 'fr') as unknown as CatalogService[]
const noop = () => {}

describe('StepChain', () => {
  it('starts with a single call to choose a trigger', () => {
    render(
      <StepChain
        state={initialState(undefined)}
        catalog={catalog}
        errors={{}}
        onSelect={noop}
        onAdd={noop}
        onMove={noop}
        onRemove={noop}
        onCondition={noop}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Quand' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choisir un évènement' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Alors' })).toBeNull()
  })

  it('shows Si, Alors and the two Oui / Non branches of a condition', () => {
    const state = initialState(seedWorkflows().find((item) => item.id === 'w2'))
    render(
      <StepChain
        state={state}
        catalog={catalog}
        errors={{}}
        onSelect={noop}
        onAdd={noop}
        onMove={noop}
        onRemove={noop}
        onCondition={noop}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Quand' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Alors' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Oui' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Non' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajouter une réaction si oui' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajouter une réaction si non' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Modifier l'étape/ })).toHaveLength(7)
  })
})
