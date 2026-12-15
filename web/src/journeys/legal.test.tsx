import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/testing/axe'
import { renderApp } from '@/testing/renderApp'

describe('Legal information', () => {
  it.each(['privacy', 'terms', 'notice'])('provides a navigable public %s page', async (page) => {
    const { container } = renderApp('/legal/' + page, { width: 360 })
    const contents = await screen.findByRole('navigation', { name: 'Sommaire' })
    const links = within(contents).getAllByRole('link')
    expect(links.length).toBeGreaterThanOrEqual(4)
    for (const link of links) {
      const section = document.querySelector(link.getAttribute('href')!)
      expect(section?.querySelector('h2')?.textContent).toBe(link.textContent)
    }
    await expectNoAxeViolations(container)
  })

  it('links to account controls and the supervisory authority', async () => {
    renderApp('/legal/privacy', { signedIn: true })
    expect(await screen.findByRole('link', { name: /Gérer mes données/ })).toHaveAttribute('href', '/settings/data')
    expect(screen.getByRole('link', { name: /plainte/ })).toHaveAttribute('href', 'https://www.cnil.fr/fr/plaintes')
  })
})
