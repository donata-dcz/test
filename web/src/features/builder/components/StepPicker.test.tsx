import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { catalog as mockCatalog } from '@/mocks/data/catalog'
import { localize } from '@/mocks/data/localize'
import type { CatalogService } from '@/features/services/types'
import { StepPicker } from './StepPicker'

const catalog = localize(mockCatalog, 'fr') as unknown as CatalogService[]

const setup = (mode: 'trigger' | 'reaction', services = catalog) => {
  const onPick = vi.fn()
  render(
    <MemoryRouter>
      <StepPicker
        open
        mode={mode}
        services={services}
        catalog={catalog}
        canAddCondition
        onClose={() => {}}
        onPick={onPick}
        onAddCondition={() => {}}
      />
    </MemoryRouter>,
  )
  return onPick
}

describe('StepPicker', () => {
  it('shows service bubbles, then the triggers of the chosen service', async () => {
    const onPick = setup('trigger')
    const dialog = await screen.findByRole('dialog', { name: 'Quand… quel service ?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'RSS et HTTP' }))
    await userEvent.click(within(dialog).getByRole('button', { name: /Nouvel article publié/ }))
    expect(onPick).toHaveBeenCalledOnce()
  })

  it('goes back to the bubbles', async () => {
    setup('reaction')
    const dialog = await screen.findByRole('dialog', { name: 'Alors… quel service ?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Notion' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Retour' }))
    expect(within(dialog).getByRole('button', { name: 'Notion' })).toBeInTheDocument()
  })

  it('offers to connect more services when some are missing', async () => {
    setup('trigger', catalog.slice(0, 1))
    expect(await screen.findByRole('link', { name: "Connecter d'autres services" })).toBeInTheDocument()
  })
})
