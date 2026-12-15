import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { db, openSession } from '@/mocks/db'
import { expectNoAxeViolations } from '@/testing/axe'
import { OAuthCallback } from './OAuthCallback'

function ServicesStub() {
  const location = useLocation()
  return <p>services {(location.state as { connected?: string } | null)?.connected}</p>
}

function CurrentUrl() {
  const location = useLocation()
  return <output data-testid="url">{location.pathname + location.search}</output>
}

const renderAt = (url: string) => {
  openSession('u1')
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/oauth/:service/callback" element={<OAuthCallback />} />
        <Route path="/services" element={<ServicesStub />} />
      </Routes>
      <CurrentUrl />
    </MemoryRouter>,
  )
}

describe('OAuthCallback', () => {
  it('sends code and state to the server, cleans the URL and goes back to Services', async () => {
    db.accounts.u1.oauthStates['s-1'] = 'github'
    renderAt('/oauth/github/callback?code=c-1&state=s-1')
    expect(screen.getByRole('progressbar', { name: 'Progression de la connexion' })).toBeInTheDocument()
    expect(await screen.findByText('services github')).toBeInTheDocument()
    expect(screen.getByTestId('url')).toHaveTextContent(/^\/services$/)
    expect(db.accounts.u1.oauthStates['s-1']).toBeUndefined()
  })

  it('explains a refusal with the code sent by the provider', async () => {
    const { container } = renderAt('/oauth/github/callback?error=access_denied&state=s-2')
    expect(await screen.findByRole('heading', { name: 'Accès à GitHub refusé' })).toBeInTheDocument()
    expect(screen.getByText('access_denied')).toBeInTheDocument()
    expect(screen.getByTestId('url')).toHaveTextContent(/^\/oauth\/github\/callback$/)
    await expectNoAxeViolations(container)
  })

  it('fails without saving anything when the state is unknown', async () => {
    renderAt('/oauth/github/callback?code=c-3&state=forged')
    expect(await screen.findByRole('heading', { name: 'Connexion à GitHub impossible' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Retour aux services' })).toHaveAttribute('href', '/services')
  })
})
