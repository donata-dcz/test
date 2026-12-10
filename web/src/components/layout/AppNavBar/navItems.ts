import type { IconName } from '@/components/ui/Icon'

export const NAV_ITEMS: { to: string; label: string; shortLabel: string; icon: IconName }[] = [
  { to: '/workflows', label: 'nav.workflows', shortLabel: 'nav.workflowsShort', icon: 'git-branch' },
  { to: '/services', label: 'nav.services', shortLabel: 'nav.services', icon: 'plug-connected' },
  { to: '/history', label: 'nav.history', shortLabel: 'nav.history', icon: 'history' },
  { to: '/settings', label: 'nav.settings', shortLabel: 'nav.settingsShort', icon: 'settings' },
]

export function initials(username: string): string {
  const parts = username.split(/[\s._-]+/).filter(Boolean)
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : username.slice(0, 2)).toUpperCase()
}
