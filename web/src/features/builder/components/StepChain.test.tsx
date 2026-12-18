import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { catalog as mockCatalog } from '@/mocks/data/catalog'
import { localize } from '@/mocks/data/localize'
import { seedWorkflows } from '@/mocks/data/seed'
import type { CatalogService } from '@/features/services/types'
import { initialState } from '../builderState'
import { StepChain } from './StepChain'

const catalog = localize(mockCatalog, 'fr') as unknown as CatalogService[]
const noop = () => {}

describe('StepChain', () => {
  it('reads as If, then: the trigger first, then each reaction, then the condition and its branches', () => {
    const state = initialState(seedWorkflows().find((item) => item.id === 'w2'))
    render(
      <StepChain
        state={state}
        catalog={catalog}
        errors={{}}
        onSelect={noop}
        onAdd={noop}
        onAddCondition={noop}
        onChooseTrigger={noop}
      />,
    )
    const labels = screen
      .getAllByRole('button', { name: /^Modifier l'étape/ })
      .map((button) => /^Modifier l'étape (Si|Alors|Condition)/.exec(button.textContent ?? '')?.[1])
    expect(labels).toEqual(['Si', 'Alors', 'Alors', 'Condition', 'Alors', 'Alors', 'Alors'])
  })

  it('opens the picker from the first block and from each "add a reaction" button', async () => {
    const onChooseTrigger = vi.fn()
    const empty = render(
      <StepChain
        state={initialState()}
        catalog={catalog}
        errors={{}}
        onSelect={noop}
        onAdd={noop}
        onAddCondition={noop}
        onChooseTrigger={onChooseTrigger}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Choisir un déclencheur/ }))
    expect(onChooseTrigger).toHaveBeenCalledOnce()
    empty.unmount()

    const onAdd = vi.fn()
    const onAddCondition = vi.fn()
    render(
      <StepChain
        state={initialState(seedWorkflows().find((item) => item.id === 'w1'))}
        catalog={catalog}
        errors={{}}
        onSelect={noop}
        onAdd={onAdd}
        onAddCondition={onAddCondition}
        onChooseTrigger={noop}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Ajouter une réaction/ }))
    expect(onAdd).toHaveBeenCalledWith('main')
    await userEvent.click(screen.getByRole('button', { name: /Ajouter une condition/ }))
    expect(onAddCondition).toHaveBeenCalledOnce()
  })
})
