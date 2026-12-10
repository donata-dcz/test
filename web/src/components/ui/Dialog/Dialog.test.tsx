import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { Button } from '../Button'
import { Dialog } from '.'

function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Déconnecter Gmail</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Déconnecter Gmail ?"
        icon="plug-connected"
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button danger>Déconnecter</Button>
          </>
        }
      >
        <p>Deux workflows passeront en pause.</p>
      </Dialog>
    </>
  )
}

describe('Dialog', () => {
  it('is a labelled modal that takes the focus and gives it back on close', async () => {
    const { container } = render(<Example />)
    const opener = screen.getByRole('button', { name: 'Déconnecter Gmail' })
    await userEvent.click(opener)

    const dialog = screen.getByRole('dialog', { name: 'Déconnecter Gmail ?' })
    expect(dialog).toHaveAttribute('open')
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus()
    await expectNoAxeViolations(container)

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('closes on Escape', async () => {
    render(<Example />)
    await userEvent.click(screen.getByRole('button', { name: 'Déconnecter Gmail' }))
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
