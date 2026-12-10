import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KeyPathChip } from '.'

describe('KeyPathChip', () => {
  it('shows the key path as plain text', () => {
    render(<KeyPathChip path="trigger.title" />)
    expect(screen.getByText('{{ trigger.title }}')).toBeInTheDocument()
  })
})
