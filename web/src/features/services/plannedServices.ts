import type { TFunction } from 'i18next'
import type { CatalogItem, CatalogService } from './types'

type Params = Record<string, string[]>

/** Actions and REActions listed in docs/project/Areas.md, with their parameters and published keys. */
const ITEMS: Record<string, { fields: string[]; outputs: string[] }> = {
  issue_assigned: {
    fields: ['repository', 'assignee'],
    outputs: ['number', 'title', 'url', 'assignee', 'repository', 'labels'],
  },
  issue_labeled: { fields: ['repository', 'label'], outputs: ['number', 'title', 'url', 'label', 'repository'] },
  repo_starred: { fields: ['repository'], outputs: ['stargazer', 'repository', 'stars_count'] },
  create_issue: { fields: ['repository', 'title', 'body'], outputs: ['number', 'url'] },
  email_received: {
    fields: ['label', 'has_attachment'],
    outputs: ['message_id', 'from', 'subject', 'snippet', 'attachment_names'],
  },
  calendar_event_upcoming: { fields: ['calendar', 'lead_hours'], outputs: ['event_id', 'title', 'start', 'location'] },
  drive_save_file: { fields: ['folder', 'name', 'source_message_id'], outputs: ['file_id', 'url'] },
  send_email: { fields: ['to', 'subject', 'body'], outputs: ['message_id'] },
  send_direct_message: { fields: ['user', 'content'], outputs: ['message_id'] },
  create_page: { fields: ['database', 'title', 'properties'], outputs: ['page_id', 'url'] },
  append_to_page: { fields: ['page_id', 'content'], outputs: ['block_id'] },
}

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

const humanize = (name: string) => name.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase())

function item(t: TFunction, name: string): CatalogItem {
  const spec = ITEMS[name]
  return {
    name,
    description: t(`services.plannedItems.${name}`),
    fields: spec.fields.map((field) => ({
      name: field,
      label: t(`services.plannedFields.${field}`, { defaultValue: humanize(field) }),
      type: field === 'body' || field === 'content' ? 'textarea' : field === 'lead_hours' ? 'number' : 'text',
      required: !['assignee', 'has_attachment'].includes(field),
    })),
    outputs: spec.outputs.map((output) => ({
      name: output,
      description: t(`services.plannedOutputs.${output}`, { defaultValue: humanize(output) }),
    })),
  }
}

/** Services on the roadmap: connectable here, but the server cannot run them yet. */
export function plannedServices(t: TFunction): CatalogService[] {
  return Object.entries(PLAN).map(([name, plan]) => ({
    name,
    title: plan.title,
    provider: plan.title,
    description: t(`services.planned.${name}`),
    auth: 'oauth2',
    planned: true,
    actions: plan.actions.map((action) => item(t, action)),
    reactions: plan.reactions.map((reaction) => item(t, reaction)),
  }))
}

/** Server services first, then the planned ones it does not offer, plus planned items missing from existing services. */
export function withPlanned(services: CatalogService[], t: TFunction): CatalogService[] {
  const completed = services.map((service) =>
    service.name === 'discord' && !service.reactions.some((reaction) => reaction.name === 'send_direct_message')
      ? { ...service, reactions: [...service.reactions, item(t, 'send_direct_message')] }
      : service,
  )
  return [
    ...completed,
    ...plannedServices(t).filter((planned) => !services.some((service) => service.name === planned.name)),
  ]
}

export type { Params }
