import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { AuthProvider } from '@/features/auth'
import { openSession } from '@/mocks/db'
import { ThemeProvider } from '@/theme/ThemeProvider'
import App from '@/App'
import { setViewport } from './viewport'

export function renderApp(
  url: string,
  { signedIn = false, width = 1440 }: { signedIn?: boolean; width?: number | null } = {},
) {
  setViewport(width)
  if (signedIn) openSession('u1')
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <AuthProvider>
            <App />
          </AuthProvider>
        ),
      },
    ],
    { initialEntries: [url] },
  )
  return {
    router,
    ...render(
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>,
    ),
  }
}
