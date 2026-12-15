import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import '@/i18n'
import '@/styles/fonts.css'
import '@/styles/tokens.css'
import '@/styles/reset.css'
import '@/styles/global.css'
import { AuthProvider } from '@/features/auth'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { demoMode } from './demo'
import App from './App'

async function enableMocks(): Promise<void> {
  if (!demoMode) return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass' })
}

const router = createBrowserRouter([
  {
    path: '*',
    element: (
      <AuthProvider>
        <App />
      </AuthProvider>
    ),
  },
])

void enableMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </StrictMode>,
  )
})
