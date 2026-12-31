import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { PasswordField, Select, TextField } from '.'

describe('TextField', () => {
  it('links its visible label and help text', async () => {
    const { container } = render(
      <TextField label="Email" type="email" autoComplete="email" help="Nous ne le partageons pas." required />,
    )
    const input = screen.getByLabelText(/Email/)
    expect(input).toBeRequired()
    expect(input).toHaveAccessibleDescription('Nous ne le partageons pas.')
    await expectNoAxeViolations(container)
  })

  it('marks the field invalid and describes it with the error', async () => {
    const { container } = render(<TextField label="Mot de passe" type="password" error="Mot de passe incorrect." />)
    const input = screen.getByLabelText('Mot de passe')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Mot de passe incorrect.')
    await expectNoAxeViolations(container)
  })

  it('shows and hides a password on demand', async () => {
    render(<PasswordField label="Mot de passe" defaultValue="secret12345678" />)
    const input = screen.getByLabelText('Mot de passe')
    const toggle = screen.getByRole('button', { name: 'Afficher le mot de passe' })
    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
  })
})

describe('Select', () => {
  it('shows an option whose value is empty instead of a blank line', () => {
    render(
      <Select
        label="Boîte"
        value=""
        placeholder=""
        options={[
          { value: '', label: 'Boîte de réception' },
          { value: 'STARRED', label: 'Favoris' },
        ]}
        onChange={() => undefined}
      />,
    )
    const select = screen.getByLabelText('Boîte') as HTMLSelectElement
    expect(select.options).toHaveLength(2)
    expect(select.selectedOptions[0]?.textContent).toBe('Boîte de réception')
  })

  it('keeps the blank line when no option has the empty value', () => {
    render(
      <Select
        label="Choix"
        value=""
        placeholder=""
        options={[{ value: 'a', label: 'A' }]}
        onChange={() => undefined}
      />,
    )
    expect((screen.getByLabelText('Choix') as HTMLSelectElement).options).toHaveLength(2)
  })
})
