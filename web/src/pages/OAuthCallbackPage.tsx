import { CenteredLayout } from '@/components/layout/CenteredLayout'
import { RequireAuth } from '@/features/auth'
import { OAuthCallback } from '@/features/services'

export function OAuthCallbackPage() {
  return (
    <RequireAuth>
      <CenteredLayout>
        <OAuthCallback />
      </CenteredLayout>
    </RequireAuth>
  )
}
