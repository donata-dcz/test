import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import i18n from './i18n'
import about from '../public/about.json'

beforeEach(async () => {
  await i18n.changeLanguage('en')
  vi.stubGlobal('fetch', () => Promise.resolve({ json: () => Promise.resolve(about) }))
})

describe('PoC', () => {
  it('builds the list of choices from the catalogue and shows the automation', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.selectOptions(await screen.findByLabelText('When this happens (Action)'), 'github.issue_assigned')
    await user.selectOptions(screen.getByLabelText('Do this (REAction)'), 'notion.create_task')
    expect(screen.getByRole('status')).toHaveTextContent('when "an issue is assigned to me (GitHub)", then "create a task (Notion)"')
  })

  it('switches to French', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByLabelText('When this happens (Action)')
    await user.selectOptions(screen.getByLabelText('Language'), 'fr')
    expect(screen.getByLabelText('Quand ceci arrive (Action)')).toBeInTheDocument()
  })

  it('has no automatic accessibility violation (contrast is not measurable in jsdom)', async () => {
    const { container } = render(<App />)
    await screen.findByLabelText('When this happens (Action)')
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations).toEqual([])
  })
})
