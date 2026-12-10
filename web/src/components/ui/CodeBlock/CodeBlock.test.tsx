import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { CodeBlock } from '.'

describe('CodeBlock', () => {
  it('lists key and value pairs as text', async () => {
    const { container } = render(
      <CodeBlock
        label="Valeurs publiées"
        entries={[
          { key: 'trigger.title', value: '"<img src=x onerror=alert(1)>"' },
          { key: 'trigger.url', value: '"github.com/area-g500/area/issues/214"' },
        ]}
      />,
    )
    expect(screen.getByRole('region', { name: 'Valeurs publiées' })).toBeInTheDocument()
    expect(screen.getByText('"<img src=x onerror=alert(1)>"')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
    await expectNoAxeViolations(container)
  })
})
