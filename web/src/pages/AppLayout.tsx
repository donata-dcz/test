import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/Skeleton'
import { RequireAuth } from '@/features/auth'
import { useShellAccount } from './useShellAccount'

export function AppLayout({ fullBleed = false }: { fullBleed?: boolean }) {
  return (
    <RequireAuth>
      <SignedInShell fullBleed={fullBleed} />
    </RequireAuth>
  )
}

function SignedInShell({ fullBleed }: { fullBleed: boolean }) {
  const account = useShellAccount()
  return (
    <AppShell account={account} fullBleed={fullBleed}>
      <Suspense fallback={<Skeleton rows={4} />}>
        <Outlet />
      </Suspense>
    </AppShell>
  )
}
