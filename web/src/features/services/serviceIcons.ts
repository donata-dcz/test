import type { IconName } from '@/components/ui/Icon'

const ICONS: Record<string, IconName> = {
  github: 'brand-github',
  google: 'brand-google',
  gmail: 'mail',
  drive: 'cloud',
  calendar: 'calendar',
  discord: 'brand-discord',
  slack: 'brand-slack',
  notion: 'brand-notion',
  rss: 'rss',
  timer: 'clock',
}

export function serviceIcon(service: string): IconName {
  return ICONS[service] ?? 'plug-connected'
}
