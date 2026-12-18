import type { User } from '@/features/auth/types'
import type { RunDetail, RunStep } from '@/features/history/types'
import type { Connection } from '@/features/services/types'
import type { LastRun, RunStatus, StepNode, Workflow } from '@/features/workflows/types'
import { allSteps } from '@/features/workflows/workflowServices'
import { L, type Text } from './localize'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const ago = (ms: number) => new Date(Date.now() - ms).toISOString()

export const DEMO_PASSWORD = 'motdepasse2026'

export type StoredWorkflow = Omit<Workflow, 'last_run'> & {
  last_run: (Omit<LastRun, 'error'> & { error: Text | null }) | null
}
export type StoredRun = Omit<RunDetail, 'steps' | 'explanation'> & {
  steps: (Omit<RunStep, 'error'> & { error: Text | null })[]
  explanation: Text[]
}

export function workflowsUsing(workflows: StoredWorkflow[], service: string): StoredWorkflow[] {
  return workflows.filter((workflow) => allSteps(workflow).some((step) => step.service === service))
}

export function seedUsers(): (User & { password: string })[] {
  return [
    {
      id: 'u1',
      username: 'deniz.test',
      email: 'deniz.test@epitech.eu',
      email_confirmed_at: ago(9 * DAY),
      password_changed_at: ago(9 * DAY),
      oidc: { provider: 'google', email: 'deniz.test@gmail.com' },
      preferences: { language: 'fr', theme: 'system' },
      session: { user_agent: 'Firefox, Windows', started_at: ago(3 * DAY) },
      password: DEMO_PASSWORD,
    },
  ]
}

const step = (id: string, service: string, name: string, params: Record<string, string>): StepNode => ({
  id,
  service,
  name,
  params,
  on_missing: 'fail',
})

export function seedWorkflows(): StoredWorkflow[] {
  const base = { updated_at: ago(2 * DAY), disabled_at: null, condition: null }
  return [
    {
      ...base,
      id: 'w1',
      name: 'Factures Gmail vers Drive',
      description: 'Quand un email avec pièce jointe arrive dans le libellé Factures',
      enabled: true,
      trigger: step('trigger', 'google', 'email_received', { label: 'Factures' }),
      reactions: [
        step('node_2', 'google', 'drive_save_file', {
          folder: 'Comptabilité',
          name: '{{ trigger.attachment_names }}',
          source_message_id: '{{ trigger.message_id }}',
        }),
        step('node_3', 'discord', 'send_channel_message', {
          channel: '#compta',
          content: 'Facture enregistrée : {{ node_2.url }}',
        }),
      ],
      last_run: { id: 'r1842', status: 'success', started_at: ago(12 * MINUTE), error: null },
    },
    {
      ...base,
      id: 'w2',
      name: 'Issues GitHub critiques',
      description: 'Quand une issue reçoit le label critical',
      enabled: true,
      trigger: step('trigger', 'github', 'issue_labeled', { repository: 'area-g500/area', label: 'critical' }),
      reactions: [
        step('node_2', 'discord', 'send_channel_message', {
          channel: '#incidents',
          content: 'Issue critique : {{ trigger.title }}',
        }),
        step('node_3', 'notion', 'create_page', { database: 'Incidents', title: '{{ trigger.title }}' }),
      ],
      condition: {
        id: 'cond_1',
        left: 'trigger.title',
        operator: 'contains',
        right: 'prod',
        if_true: [
          step('node_5', 'google', 'send_email', {
            to: 'astreinte@area.dev',
            subject: '{{ trigger.title }}',
            body: '{{ trigger.url }}',
          }),
          step('node_6', 'discord', 'send_channel_message', {
            channel: '#on-call',
            content: '@astreinte {{ trigger.url }}',
          }),
        ],
        if_false: [
          step('node_7', 'github', 'create_issue', {
            repository: 'area-g500/area',
            title: 'Suivi : {{ trigger.title }}',
            body: '{{ trigger.url }}',
          }),
        ],
      },
      last_run: {
        id: 'r1839',
        status: 'failed',
        started_at: ago(2 * HOUR),
        error: L('Discord a répondu 429', 'Discord returned 429'),
      },
    },
    {
      ...base,
      id: 'w3',
      name: 'Veille RSS hebdomadaire',
      description: 'Chaque nouvel article du blog de l’équipe',
      enabled: true,
      trigger: step('trigger', 'rss', 'new_item', { feed_url: 'https://blog.area.dev/rss' }),
      reactions: [step('node_2', 'notion', 'create_page', { database: 'Veille', title: '{{ trigger.title }}' })],
      last_run: { id: 'r1841', status: 'skipped', started_at: ago(3 * HOUR), error: null },
    },
    {
      ...base,
      id: 'w4',
      name: 'Nouvelles étoiles du dépôt',
      description: 'Quand area-g500 reçoit une étoile',
      enabled: true,
      trigger: step('trigger', 'github', 'repo_starred', { repository: 'area-g500/area' }),
      reactions: [
        step('node_2', 'discord', 'send_channel_message', {
          channel: '#general',
          content: 'Merci {{ trigger.stargazer }} !',
        }),
      ],
      last_run: { id: 'r1834', status: 'success', started_at: ago(3 * DAY), error: null },
    },
    {
      ...base,
      id: 'w5',
      name: 'Rappel des échéances',
      description: '24 h avant un évènement Google Agenda',
      enabled: false,
      disabled_at: ago(5 * DAY),
      trigger: step('trigger', 'google', 'calendar_event_upcoming', { calendar: 'Principal', lead_hours: '24' }),
      reactions: [
        step('node_2', 'discord', 'send_channel_message', {
          channel: '#planning',
          content: 'Demain : {{ trigger.title }}',
        }),
      ],
      last_run: null,
    },
  ]
}

export type StoredConnection = Omit<Connection, 'scopes' | 'denied' | 'workflows'> & {
  scopes: { scope: string; description: Text }[]
  denied: Text[]
}

export function seedConnections(): StoredConnection[] {
  return [
    {
      service: 'discord',
      status: 'connected',
      account: 'deniz#2026',
      connected_at: ago(30 * DAY),
      expired_at: null,
      scopes: [
        {
          scope: 'messages.write',
          description: L('Publier des messages dans vos salons', 'Post messages in your channels'),
        },
      ],
      denied: [L('Lire vos messages privés', 'Read your private messages')],
      token_refreshed_at: null,
      manage_url: 'https://discord.com/settings/authorized-apps',
    },
    {
      service: 'google',
      status: 'connected',
      account: 'deniz.test@gmail.com',
      connected_at: ago(11 * DAY),
      expired_at: null,
      scopes: [
        {
          scope: 'gmail.readonly',
          description: L('Lire les emails reçus et leurs pièces jointes', 'Read received emails and their attachments'),
        },
        { scope: 'gmail.send', description: L('Envoyer des emails en votre nom', 'Send emails on your behalf') },
        { scope: 'drive.file', description: L('Créer des fichiers dans Drive', 'Create files in Drive') },
      ],
      denied: [
        L('Supprimer ou modifier vos emails', 'Delete or edit your emails'),
        L('Voir votre mot de passe Google', 'See your Google password'),
        L('Modifier les paramètres de votre compte', 'Change your account settings'),
      ],
      token_refreshed_at: ago(4 * HOUR),
      manage_url: 'https://myaccount.google.com/permissions',
    },
    {
      service: 'github',
      status: 'expired',
      account: 'deniz-test',
      connected_at: ago(20 * DAY),
      expired_at: ago(HOUR),
      scopes: [
        {
          scope: 'repo:status',
          description: L(
            'Lire les issues et les étoiles de vos dépôts',
            'Read the issues and stars of your repositories',
          ),
        },
        { scope: 'public_repo', description: L('Commenter les issues', 'Comment on issues') },
      ],
      denied: [
        L('Supprimer un dépôt', 'Delete a repository'),
        L('Voir votre mot de passe GitHub', 'See your GitHub password'),
      ],
      token_refreshed_at: null,
      manage_url: 'https://github.com/settings/applications',
    },
    {
      service: 'notion',
      status: 'connected',
      account: 'Espace AREA',
      connected_at: ago(15 * DAY),
      expired_at: null,
      scopes: [
        {
          scope: 'insert_content',
          description: L('Créer des pages dans les bases partagées', 'Create pages in shared databases'),
        },
      ],
      denied: [L('Lire les pages non partagées', 'Read pages that were not shared')],
      token_refreshed_at: null,
      manage_url: null,
    },
  ]
}

const RUN_PLAN: [string, RunStatus, string, number, number][] = [
  ['w1', 'success', 'Email de factures@ovh.com, 1 pièce jointe', 12 * MINUTE, 1200],
  ['w3', 'skipped', 'Aucun nouvel article', 3 * HOUR, 400],
  ['w2', 'failed', 'Issue #214 étiquetée critical', 2 * HOUR, 3400],
  ['w1', 'success', 'Email de billing@github.com, 1 pièce jointe', 5 * HOUR, 1600],
  ['w4', 'success', 'Étoile de @mbertrand', 3 * DAY, 800],
  ['w2', 'success', 'Issue #209 étiquetée critical', 1 * DAY, 2900],
  ['w1', 'success', 'Email de factures@free.fr, 2 pièces jointes', 1 * DAY + 5 * HOUR, 2100],
  ['w3', 'success', '4 nouveaux articles', 2 * DAY, 5700],
]

export function seedRuns(workflows: StoredWorkflow[]): StoredRun[] {
  const runs: StoredRun[] = []
  for (let index = 0; index < 40; index += 1) {
    const [workflowId, status, event, age, duration] = RUN_PLAN[index % RUN_PLAN.length]
    const workflow = workflows.find((item) => item.id === workflowId)!
    const number = 1842 - index
    const started = Date.now() - age - Math.floor(index / RUN_PLAN.length) * 3 * DAY
    runs.push(runDetail(workflow, number, status, event, started, duration))
  }
  runs.sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
  runs.forEach((run, index) => Object.assign(run, { number: 1842 - index, id: `r${1842 - index}` }))
  for (const workflow of workflows) {
    const latest = runs.find((run) => run.workflow_id === workflow.id)
    if (workflow.last_run && latest) workflow.last_run.id = latest.id
  }
  return runs
}

function runDetail(
  workflow: StoredWorkflow,
  number: number,
  status: RunStatus,
  event: string,
  started: number,
  duration: number,
): StoredRun {
  const failedAt = status === 'failed' ? 'node_2' : null
  let stopped = status === 'skipped'
  const steps: StoredRun['steps'] = []
  const all = [workflow.trigger, ...workflow.reactions]
  for (const node of all) {
    const failed = node.id === failedAt
    const ran = !stopped || node.id === 'trigger'
    steps.push({
      node_id: node.id,
      kind: node.id === 'trigger' ? 'trigger' : 'reaction',
      service_title: node.service === 'google' ? 'Google' : node.service[0].toUpperCase() + node.service.slice(1),
      title: node.name,
      branch: null,
      size: 1,
      status: failed ? 'failed' : ran ? 'success' : 'not_run',
      duration_ms: ran ? (failed ? duration - 300 : 200) : null,
      data:
        node.id === 'trigger'
          ? [
              { key: 'trigger.title', value: '"Le webhook Stripe double les paiements"' },
              { key: 'trigger.url', value: '"github.com/area-g500/area/issues/214"' },
            ]
          : Object.entries(node.params).map(([key, value]) => ({ key, value: JSON.stringify(value) })),
      error: failed
        ? L(
            'Discord a répondu 429 Too Many Requests. Le nœud est configuré pour arrêter le run quand il échoue.',
            'Discord returned 429 Too Many Requests. The node is set to stop the run when it fails.',
          )
        : null,
    })
    if (failed || node.id === 'trigger') stopped = stopped || failed
  }
  if (workflow.condition) {
    const condition = workflow.condition
    steps.push({
      node_id: condition.id,
      kind: 'condition',
      service_title: null,
      title: `${condition.left} ${condition.operator} ${condition.right}`,
      branch: null,
      size: 1,
      status: stopped ? 'not_run' : 'success',
      duration_ms: null,
      data: [],
      error: null,
    })
    for (const [branch, nodes] of [
      ['true', condition.if_true],
      ['false', condition.if_false],
    ] as const) {
      steps.push({
        node_id: nodes.map((node) => node.id).join(', '),
        kind: 'branch',
        service_title: null,
        title: nodes.map((node) => node.service).join(' → '),
        branch,
        size: nodes.length,
        status: 'not_run',
        duration_ms: null,
        data: [],
        error: null,
      })
    }
  }
  const executed = steps.filter((item) => item.status !== 'not_run').length
  return {
    id: `r${number}`,
    number,
    workflow_id: workflow.id,
    workflow_name: workflow.name,
    status,
    event,
    started_at: new Date(started).toISOString(),
    finished_at: new Date(started + duration).toISOString(),
    duration_ms: duration,
    steps,
    steps_total:
      steps.length +
      (workflow.condition ? workflow.condition.if_true.length + workflow.condition.if_false.length - 2 : 0),
    steps_executed: executed,
    explanation:
      status === 'failed'
        ? [
            L(
              "Le message Discord a été refusé pour cause de limite de débit, et le run s'est arrêté à node_2 comme prévu par la configuration de ce nœud.",
              'Discord refused the message because of its rate limit, and the run stopped at node_2 as this node is configured to.',
            ),
            L(
              "Les étapes suivantes n'ont pas été exécutées. Aucun message n'a été envoyé deux fois.",
              'The following steps did not run. No message was sent twice.',
            ),
          ]
        : status === 'skipped'
          ? [
              L(
                "Le déclencheur n'a rien trouvé de nouveau : aucune réaction n'a été exécutée.",
                'The trigger found nothing new: no reaction ran.',
              ),
            ]
          : [L('Toutes les étapes se sont exécutées sans erreur.', 'Every step ran without error.')],
    origin: {
      source: `Webhook ${workflow.trigger.service}`,
      identifier: `${workflow.trigger.name}:${number}`,
      received_at: new Date(started - 1000).toISOString(),
    },
  }
}
