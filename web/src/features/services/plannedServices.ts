import type { TFunction } from 'i18next'
import type { CatalogItem, CatalogService } from './types'

const PLAN: Record<string, { title: string; actions: string[]; reactions: string[] }> = {
  github: {
    title: 'GitHub',
    actions: ['issue_assigned', 'issue_labeled', 'repo_starred'],
    reactions: ['create_issue'],
  },
  google: {
    title: 'Google',
    actions: ['email_received', 'calendar_event_upcoming'],
    reactions: ['drive_save_file', 'send_email'],
  },
  notion: { title: 'Notion', actions: [], reactions: ['create_page', 'append_to_page'] },
}

/** Services on the roadmap: visible on the Services page, not connectable yet. */
export function plannedServices(t: TFunction): CatalogService[] {
  const item = (name: string): CatalogItem => ({
    name,
    description: t(`services.plannedItems.${name}`),
    fields: [],
    outputs: [],
  })
  return Object.entries(PLAN).map(([name, plan]) => ({
    name,
    title: plan.title,
    provider: plan.title,
    description: t(`services.planned.${name}`),
    auth: 'oauth2',
    planned: true,
    actions: plan.actions.map(item),
    reactions: plan.reactions.map(item),
  }))
}

/** Server services first, then the planned ones the server does not offer yet. */
export const withPlanned = (services: CatalogService[], t: TFunction): CatalogService[] => [
  ...services,
  ...plannedServices(t).filter((planned) => !services.some((service) => service.name === planned.name)),
]
