import type { IconName } from '@/components/ui/Icon'

export const NAV_ITEMS: { to: string; label: string; shortLabel: string; icon: IconName }[] = [
  { to: '/workflows', label: 'nav.workflows', shortLabel: 'nav.workflowsShort', icon: 'workflow' },
  { to: '/services', label: 'nav.services', shortLabel: 'nav.services', icon: 'grid' },
  { to: '/history', label: 'nav.history', shortLabel: 'nav.history', icon: 'history' },
  { to: '/settings', label: 'nav.settings', shortLabel: 'nav.settingsShort', icon: 'sliders' },
]

export function initials(username: string): string {
  return (Array.from(username.trim())[0] ?? '?').toUpperCase()
}
