import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Logo } from '.'

describe('Logo', () => {
  it('is named by its text, the mark is decorative', async () => {
    const { container } = render(<Logo />)
    expect(screen.getByText('Area')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    await expectNoAxeViolations(container)
  })
})
