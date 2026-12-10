import type { AccountMenuProps } from '@/components/layout/AppNavBar'
import { useAuth } from '@/features/auth'
import { settingsApi } from '@/features/settings'

export function useShellAccount(): AccountMenuProps {
  const { user, signOut, updateUser } = useAuth()
  return {
    username: user?.username ?? '',
    email: user?.email ?? '',
    onSignOut: () => void signOut(),
    onSavePreferences: (preferences) => void settingsApi.update({ preferences }).then(updateUser, () => undefined),
  }
}
