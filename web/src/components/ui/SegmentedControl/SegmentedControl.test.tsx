import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { SegmentedControl } from '.'

function Theme() {
  const [value, setValue] = useState<'light' | 'dark' | 'system'>('light')
  return (
    <SegmentedControl
      label="Thème"
      value={value}
      onChange={setValue}
      options={[
        { value: 'light', label: 'Clair' },
        { value: 'dark', label: 'Sombre' },
        { value: 'system', label: 'Système' },
      ]}
    />
  )
}

describe('SegmentedControl', () => {
  it('is a radio group driven by the keyboard', async () => {
    const { container } = render(<Theme />)
    expect(screen.getByRole('radiogroup', { name: 'Thème' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Clair' })).toBeChecked()

    await userEvent.click(screen.getByRole('radio', { name: 'Sombre' }))
    expect(screen.getByRole('radio', { name: 'Sombre' })).toBeChecked()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked()
    await expectNoAxeViolations(container)
  })
})
