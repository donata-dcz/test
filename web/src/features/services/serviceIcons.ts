import type { IconName } from '@/components/ui/Icon'

const ICONS: Record<string, IconName> = {
  github: 'git-branch',
  google: 'mail',
  gmail: 'mail',
  drive: 'file-text',
  calendar: 'calendar',
  discord: 'message-square',
  slack: 'message-square',
  notion: 'file-text',
  rss: 'rss',
  timer: 'timer',
  http: 'globe',
}

export function serviceIcon(service: string): IconName {
  return ICONS[service] ?? 'plug-connected'
}
