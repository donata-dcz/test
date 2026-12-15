import { delay, http, HttpResponse, type RequestHandler } from 'msw'
import { API_URL } from '@/api/client'
import type { RunDetail } from '@/features/history/types'
import type { Connection } from '@/features/services/types'
import type { Workflow, WorkflowDefinition } from '@/features/workflows/types'
import { catalogFor, simulatedServices } from './hybridCatalog'
import { langOf, localize, type Lang } from './data/localize'
import { workflowsUsing, type StoredConnection, type StoredRun, type StoredWorkflow } from './data/seed'
import { accountData, closeSession, db, openSession, publicUser, sessionData, sessionUser } from './db'

const url = (path: string) => `${API_URL}${path}`
const PASSWORD_RULE = /^(?=.*\d)(?=.*[^\p{L}\p{N}\s]).{12,}$/u
const json = (body: unknown, status = 200, headers?: Record<string, string>) =>
  HttpResponse.json(body as never, { status, headers })
const noContent = () => new HttpResponse(null, { status: 204 })
const unauthorized = () => json({ detail: 'Not authenticated' }, 401)

async function body<T>(request: Request): Promise<T> {
  return (await request.json()) as T
}

function validate(definition: WorkflowDefinition, lang: Lang) {
  const errors: { loc: (string | number)[]; msg: string }[] = []
  const services = catalogFor(lang)
  const fr = lang === 'fr'
  if (!definition.name?.trim())
    errors.push({ loc: ['body', 'name'], msg: fr ? 'Donnez un nom au workflow.' : 'Give the workflow a name.' })
  const known = new Set<string>()
  const check = (node: WorkflowDefinition['trigger'], loc: (string | number)[], kind: 'actions' | 'reactions') => {
    const item = services
      .find((service) => service.name === node.service)
      ?.[kind].find((entry) => entry.name === node.name)
    if (!item) {
      errors.push({
        loc,
        msg: fr ? 'Cette étape n’existe pas dans le catalogue.' : 'This step is not in the catalogue.',
      })
      return
    }
    for (const field of item.fields) {
      const value = node.params[field.name] ?? ''
      if (node.service === 'timer' && field.name === 'hour' && value && (!/^\d+$/.test(value) || Number(value) > 23)) {
        errors.push({
          loc: [...loc, 'params', field.name],
          msg: fr ? 'Indiquez une heure entière de 0 à 23.' : 'Enter a whole hour from 0 to 23.',
        })
      }
      if (field.required && !value.trim())
        errors.push({
          loc: [...loc, 'params', field.name],
          msg: fr ? 'Ce champ est obligatoire.' : 'This field is required.',
        })
      for (const [, key] of value.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)) {
        if (!known.has(key))
          errors.push({
            loc: [...loc, 'params', field.name],
            msg: fr
              ? `{{ ${key} }} n’est publiée par aucune étape précédente.`
              : `{{ ${key} }} is not published by any earlier step.`,
          })
      }
    }
    item.outputs.forEach((output) => known.add(`${node.id}.${output.name}`))
  }
  check(definition.trigger, ['body', 'trigger'], 'actions')
  definition.reactions.forEach((node, index) => check(node, ['body', 'reactions', index], 'reactions'))
  if (definition.condition) {
    const before = new Set(known)
    for (const branch of ['if_true', 'if_false'] as const) {
      definition.condition[branch].forEach((node, index) =>
        check(node, ['body', 'condition', branch, index], 'reactions'),
      )
      known.clear()
      before.forEach((key) => known.add(key))
    }
  }
  return errors
}

function localizedConnection(connection: StoredConnection, lang: Lang, workflows: StoredWorkflow[]): Connection {
  const usedBy = workflowsUsing(workflows, connection.service).map(({ id, name }) => ({ id, name }))
  return localize({ ...connection, workflows: usedBy }, lang) as Connection
}

const localizedWorkflow = (workflow: StoredWorkflow, lang: Lang) => localize(workflow, lang) as Workflow

function localizedRun(stored: StoredRun, lang: Lang, workflows: StoredWorkflow[]): RunDetail {
  const run = localize(stored, lang) as RunDetail
  const services = catalogFor(lang)
  const service = (name: string) => services.find((entry) => entry.name === name)
  const workflow = workflows.find((item) => item.id === run.workflow_id)
  const nodes = workflow
    ? [
        workflow.trigger,
        ...workflow.reactions,
        ...(workflow.condition ? [...workflow.condition.if_true, ...workflow.condition.if_false] : []),
      ]
    : []
  return {
    ...run,
    steps: run.steps.map((step) => {
      if (step.kind === 'branch') {
        const titles = step.node_id
          .split(', ')
          .map((id) => service(nodes.find((node) => node.id === id)?.service ?? '')?.title ?? id)
        return { ...step, title: titles.join(lang === 'fr' ? ' puis ' : ' then ') }
      }
      if (step.kind === 'condition') return step
      const node = nodes.find((item) => item.id === step.node_id)
      const entry = node && service(node.service)
      const item = entry?.[step.kind === 'trigger' ? 'actions' : 'reactions'].find(
        (candidate) => candidate.name === node?.name,
      )
      return { ...step, service_title: entry?.title ?? step.service_title, title: item?.description ?? step.title }
    }),
  }
}

export const privateHandlers: RequestHandler[] = [
  http.all(url('/*'), async () => {
    if (import.meta.env.MODE !== 'test') await delay(250)
  }),

  http.get(url('/auth/session'), () => {
    const user = sessionUser()
    return json({ user: user ? publicUser(user) : null })
  }),
  http.post(url('/auth/login'), async ({ request }) => {
    if (Date.now() < db.lockedUntil)
      return json({ detail: 'Too many attempts' }, 429, {
        'Retry-After': String(Math.ceil((db.lockedUntil - Date.now()) / 1000)),
      })
    const { email, password } = await body<{ email: string; password: string }>(request)
    const user = db.users.find((entry) => entry.email === email.trim().toLowerCase())
    if (!user || user.password !== password) {
      db.failedLogins += 1
      if (db.failedLogins >= 5) {
        db.failedLogins = 0
        db.lockedUntil = Date.now() + 60_000
        return json({ detail: 'Too many attempts' }, 429, { 'Retry-After': '60' })
      }
      return json({ detail: 'Invalid credentials' }, 401)
    }
    if (!user.email_confirmed_at) return json({ detail: 'Email not confirmed' }, 403)
    db.failedLogins = 0
    openSession(user.id)
    return json(publicUser(user))
  }),
  http.post(url('/auth/logout'), () => {
    closeSession()
    return noContent()
  }),
  http.post(url('/auth/register'), async ({ request }) => {
    const input = await body<{ username: string; email: string; password: string }>(request)
    const email = input.email.trim().toLowerCase()
    if (db.users.some((user) => user.email === email || user.username === input.username))
      return json({ detail: 'Already used' }, 409)
    if (!PASSWORD_RULE.test(input.password))
      return json({ detail: [{ loc: ['body', 'password'], msg: 'Weak password' }] }, 422)
    db.users.push({
      id: `u${(db.nextId += 1)}`,
      username: input.username,
      email,
      email_confirmed_at: new Date().toISOString(),
      password_changed_at: new Date().toISOString(),
      oidc: null,
      preferences: { language: langOf(request), theme: 'system' },
      session: { user_agent: 'Firefox, Windows', started_at: new Date().toISOString() },
      password: input.password,
    })
    return new HttpResponse(null, { status: 201 })
  }),
  http.post(url('/auth/verify-email/resend'), () => json(null, 202)),
  http.post(url('/auth/verify-email'), async ({ request }) => {
    const { token } = await body<{ token: string }>(request)
    const user = db.users.find((entry) => token === `verify:${entry.email}`)
    if (!user) return json({ detail: 'Invalid token' }, 400)
    user.email_confirmed_at = new Date().toISOString()
    openSession(user.id)
    return json(publicUser(user))
  }),
  http.post(url('/auth/forgot-password'), async ({ request }) => {
    const { email } = await body<{ email: string }>(request)
    if (import.meta.env.MODE !== 'test' && db.users.some((user) => user.email === email.trim().toLowerCase()))
      console.info(`[mock] Lien de réinitialisation : /reset-password#token=reset:${email.trim().toLowerCase()}`)
    return noContent()
  }),
  http.post(url('/auth/reset-password/check'), async ({ request }) => {
    const { token } = await body<{ token: string }>(request)
    const user = db.users.find((entry) => token === `reset:${entry.email}`)
    if (!user) return json({ detail: 'Invalid token' }, 400)
    return json({ email: user.email, expires_at: new Date(Date.now() + 30 * 60_000).toISOString() })
  }),
  http.post(url('/auth/reset-password'), async ({ request }) => {
    const { token, password } = await body<{ token: string; password: string }>(request)
    const user = db.users.find((entry) => token === `reset:${entry.email}`)
    if (!user) return json({ detail: 'Invalid token' }, 400)
    if (password === user.password)
      return json(
        { detail: [{ loc: ['body', 'password'], msg: 'Same as the old password', type: 'same_password' }] },
        422,
      )
    user.password = password
    user.password_changed_at = new Date().toISOString()
    openSession(user.id)
    return json(publicUser(user))
  }),
  http.delete(url('/auth/oidc/google'), async ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const { password } = await body<{ password?: string }>(request)
    if (password !== user.password) return json({ detail: 'Wrong password' }, 403)
    user.oidc = null
    return json(publicUser(user))
  }),

  http.post(url('/users/me/password'), async ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const input = await body<{ current_password: string; new_password: string }>(request)
    if (input.current_password !== user.password)
      return json({ detail: [{ loc: ['body', 'current_password'], msg: 'Wrong password' }] }, 422)
    if (!PASSWORD_RULE.test(input.new_password))
      return json({ detail: [{ loc: ['body', 'new_password'], msg: 'Weak password' }] }, 422)
    if (input.new_password === user.password)
      return json(
        { detail: [{ loc: ['body', 'new_password'], msg: 'Same as the old password', type: 'same_password' }] },
        422,
      )
    user.password = input.new_password
    user.password_changed_at = new Date().toISOString()
    return json(publicUser(user))
  }),
  http.patch(url('/users/me'), async ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const changes = await body<{ username?: string; email?: string; preferences?: object }>(request)
    if (changes.username !== undefined) user.username = changes.username
    if (changes.email !== undefined && changes.email.trim().toLowerCase() !== user.email) {
      user.email = changes.email.trim().toLowerCase()
      user.email_confirmed_at = null
    }
    if (changes.preferences) user.preferences = { ...user.preferences, ...changes.preferences }
    return json(publicUser(user))
  }),
  http.get(url('/users/me/summary'), ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const services = catalogFor(langOf(request))
    const data = accountData(user.id)
    return json({
      workflows: data.workflows.length,
      runs: data.runs.length,
      services: data.connections.map(
        (connection) => services.find((service) => service.name === connection.service)?.title ?? connection.service,
      ),
    })
  }),
  http.get(url('/users/me/export'), ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const data = accountData(user.id)
    return json({
      account: publicUser(user),
      workflows: data.workflows.map((workflow) => localizedWorkflow(workflow, langOf(request))),
      runs: localize(
        data.runs.map(({ steps: _steps, ...run }) => run),
        langOf(request),
      ),
    })
  }),
  http.delete(url('/users/me'), async ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const { confirmation } = await body<{ confirmation: string }>(request)
    if (confirmation !== 'SUPPRIMER' && confirmation !== 'DELETE')
      return json({ detail: [{ loc: ['body', 'confirmation'], msg: 'Type SUPPRIMER or DELETE' }] }, 422)
    delete db.accounts[user.id]
    db.users = db.users.filter((entry) => entry.id !== user.id)
    closeSession()
    return noContent()
  }),

  http.get(url('/services/connections'), ({ request }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const lang = langOf(request)
    return json(data.connections.map((connection) => localizedConnection(connection, lang, data.workflows)))
  }),
  http.post(url('/services/:service/connect'), ({ params }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const state = crypto.randomUUID()
    data.oauthStates[state] = String(params.service)
    return json({
      authorization_url: `${window.location.origin}/oauth/${params.service}/callback?code=mock-code&state=${state}`,
    })
  }),
  http.post(url('/services/:service/callback'), async ({ request, params }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const { state } = await body<{ code: string; state: string }>(request)
    const service = String(params.service)
    if (data.oauthStates[state] !== service) return json({ detail: 'Invalid state' }, 400)
    delete data.oauthStates[state]
    let connection = data.connections.find((entry) => entry.service === service)
    if (connection)
      Object.assign(connection, { status: 'connected', expired_at: null, connected_at: new Date().toISOString() })
    else {
      connection = {
        service,
        status: 'connected',
        account: 'deniz.test',
        connected_at: new Date().toISOString(),
        expired_at: null,
        scopes: [],
        denied: [],
        token_refreshed_at: null,
        manage_url: null,
      }
      data.connections.push(connection)
    }
    return json(localizedConnection(connection, langOf(request), data.workflows))
  }),
  http.delete(url('/services/:service/connection'), ({ params }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    data.connections = data.connections.filter((entry) => entry.service !== params.service)
    workflowsUsing(data.workflows, String(params.service)).forEach((workflow) =>
      Object.assign(workflow, { enabled: false, disabled_at: new Date().toISOString() }),
    )
    return noContent()
  }),

  http.get(url('/workflows'), ({ request }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    return json({
      items: data.workflows.map((workflow) => localizedWorkflow(workflow, langOf(request))),
      stats: {
        runs_this_week: data.runs.filter((run) => Date.now() - Date.parse(run.started_at) < 7 * 86_400_000).length,
        failures_24h: data.runs.filter(
          (run) => run.status === 'failed' && Date.now() - Date.parse(run.started_at) < 86_400_000,
        ).length,
      },
    })
  }),
  http.get(url('/workflows/:id'), ({ params, request }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const workflow = data.workflows.find((item) => item.id === params.id)
    return workflow ? json(localizedWorkflow(workflow, langOf(request))) : json({ detail: 'Not found' }, 404)
  }),
  http.post(url('/workflows'), async ({ request }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const definition = await body<WorkflowDefinition>(request)
    const errors = validate(definition, langOf(request))
    if (errors.length) return json({ detail: errors }, 422)
    const workflow: StoredWorkflow = {
      ...definition,
      id: `w${(db.nextId += 1)}`,
      enabled: true,
      updated_at: new Date().toISOString(),
      disabled_at: null,
      last_run: null,
    }
    data.workflows.unshift(workflow)
    return json(localizedWorkflow(workflow, langOf(request)), 201)
  }),
  http.put(url('/workflows/:id'), async ({ request, params }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const workflow = data.workflows.find((item) => item.id === params.id)
    if (!workflow) return json({ detail: 'Not found' }, 404)
    const definition = await body<WorkflowDefinition>(request)
    const errors = validate(definition, langOf(request))
    if (errors.length) return json({ detail: errors }, 422)
    Object.assign(workflow, definition, { updated_at: new Date().toISOString() })
    return json(localizedWorkflow(workflow, langOf(request)))
  }),
  http.patch(url('/workflows/:id'), async ({ request, params }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const workflow = data.workflows.find((item) => item.id === params.id)
    if (!workflow) return json({ detail: 'Not found' }, 404)
    const { enabled } = await body<{ enabled: boolean }>(request)
    Object.assign(workflow, { enabled, disabled_at: enabled ? null : new Date().toISOString() })
    return json(localizedWorkflow(workflow, langOf(request)))
  }),
  http.delete(url('/workflows/:id'), ({ params }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    data.workflows = data.workflows.filter((item) => item.id !== params.id)
    return noContent()
  }),

  http.get(url('/runs'), ({ request }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const query = new URL(request.url).searchParams
    const search = (query.get('q') ?? '').trim().toLowerCase().replace(/^#/, '')
    const status = query.get('status') ?? 'all'
    const workflow = query.get('workflow')
    const periodMs =
      { '24h': 86_400_000, '7d': 7 * 86_400_000, '30d': 30 * 86_400_000 }[query.get('period') ?? '7d'] ?? 7 * 86_400_000
    const page = Math.max(1, Number(query.get('page') ?? 1))
    const size = Number(query.get('page_size') ?? 8)
    const items = [...data.runs]
      .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
      .filter(
        (run) =>
          (status === 'all' || run.status === status) &&
          (!workflow || run.workflow_id === workflow) &&
          Date.now() - Date.parse(run.started_at) <= periodMs &&
          (!search || run.workflow_name.toLowerCase().includes(search) || String(run.number).includes(search)),
      )
    return json({
      items: items
        .slice((page - 1) * size, page * size)
        .map(({ steps: _s, explanation: _e, origin: _o, ...run }) => run),
      total: items.length,
      page,
      page_size: size,
    })
  }),
  http.get(url('/runs/:id'), ({ params, request }) => {
    const data = sessionData()
    if (!data) return unauthorized()
    const run = data.runs.find((item) => item.id === params.id)
    return run ? json(localizedRun(run, langOf(request), data.workflows)) : json({ detail: 'Not found' }, 404)
  }),
]

export const handlers: RequestHandler[] = [
  ...privateHandlers,
  http.get(url('/about.json'), ({ request }) =>
    json({
      client: { host: request.headers.get('Host') ?? 'localhost' },
      server: { current_time: Math.floor(Date.now() / 1000), services: simulatedServices(langOf(request)) },
    }),
  ),
  http.get(url('/services'), ({ request }) => json(simulatedServices(langOf(request)))),
  http.get(url('/healthz'), () => json({ status: 'ok', checks: { database: 'ok' } })),
]
