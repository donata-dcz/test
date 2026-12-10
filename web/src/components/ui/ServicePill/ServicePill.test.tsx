import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { ServiceChain } from '.'

describe('ServiceChain', () => {
  it('reads as "Gmail, puis Drive, puis Discord"', async () => {
    const { container } = render(<ServiceChain services={['Gmail', 'Drive', 'Discord']} />)
    expect(container.textContent?.replace(/\s+/g, ' ').trim()).toBe('Gmail, puis Drive, puis Discord')
    await expectNoAxeViolations(container)
  })
})
