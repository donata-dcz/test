import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Icon, iconUrl, ICON_NAMES } from '.'

describe('Icon', () => {
  it('has a downloaded SVG for every icon name', () => {
    for (const name of ICON_NAMES) expect(iconUrl(name), name).toBeTruthy()
  })

  it('is hidden from assistive technologies when decorative', () => {
    const { container } = render(<Icon name="search" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('exposes its label when meaningful', async () => {
    const { container } = render(<Icon name="trash" label="Supprimer" />)
    expect(screen.getByRole('img', { name: 'Supprimer' })).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })
})
