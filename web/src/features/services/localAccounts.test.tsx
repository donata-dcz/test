import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import { ConnectDialog } from './components/ConnectDialog'
import { localAccounts } from './localAccounts'
import { plannedServices } from './plannedServices'

describe('planned services', () => {
  beforeEach(() => window.localStorage.clear())

  it('can be connected, paused and disconnected without the server', () => {
    const [github] = plannedServices(i18n.t.bind(i18n))
    localAccounts.connect(github, 'Demo', (name) => name)
    expect(localAccounts.connections().map((item) => item.service)).toEqual(['github'])
    expect(localAccounts.connections()[0].scopes.length).toBeGreaterThan(0)
    localAccounts.setEnabled('github', false)
    expect(localAccounts.isPaused('github')).toBe(true)
    localAccounts.remove('github')
    expect(localAccounts.connections()).toEqual([])
    expect(localAccounts.isPaused('github')).toBe(false)
  })

  it('asks for consent before connecting', async () => {
    const [github] = plannedServices(i18n.t.bind(i18n))
    const onAuthorize = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <ConnectDialog service={github} onClose={() => {}} onAuthorize={onAuthorize} />
      </I18nextProvider>,
    )
    await userEvent.click(await screen.findByRole('button', { name: /Autoriser GitHub/ }))
    expect(onAuthorize).toHaveBeenCalledWith(github)
  })
})
