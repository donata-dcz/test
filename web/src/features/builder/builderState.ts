import type { FieldError } from '@/api/client'
import type { CatalogItem, CatalogService } from '@/features/services/types'
import type { ConditionNode, OnMissing, StepNode, WorkflowDefinition } from '@/features/workflows/types'

export type Target = 'main' | 'if_true' | 'if_false'

export interface BuilderState {
  name: string
  description: string
  trigger: StepNode | null
  reactions: StepNode[]
  condition: ConditionNode | null
  selected: string | null
  target: Target
  dirty: boolean
}

export type BuilderAction =
  | { type: 'info'; field: 'name' | 'description'; value: string }
  | { type: 'setTrigger'; service: string; item: string }
  | { type: 'removeTrigger' }
  | { type: 'addReaction'; service: string; item: string }
  | { type: 'addCondition' }
  | { type: 'param'; id: string; field: string; value: string }
  | { type: 'onMissing'; id: string; value: OnMissing }
  | { type: 'conditionField'; field: 'left' | 'operator' | 'right'; value: string }
  | { type: 'remove'; id: string }
  | { type: 'move'; id: string; direction: -1 | 1 }
  | { type: 'select'; id: string | null }
  | { type: 'target'; target: Target }
  | { type: 'saved' }
  | { type: 'reset'; state: BuilderState }

export const CONDITION_ID = 'cond_1'

export function initialState(definition?: WorkflowDefinition): BuilderState {
  return {
    name: definition?.name ?? '',
    description: definition?.description ?? '',
    trigger: definition?.trigger ?? null,
    reactions: definition?.reactions ?? [],
    condition: definition?.condition ?? null,
    selected: null,
    target: definition?.condition ? 'if_true' : 'main',
    dirty: false,
  }
}

export function stepsOf(state: Pick<BuilderState, 'trigger' | 'reactions' | 'condition'>): StepNode[] {
  return [
    ...(state.trigger ? [state.trigger] : []),
    ...state.reactions,
    ...(state.condition ? [...state.condition.if_true, ...state.condition.if_false] : []),
  ]
}

function nextId(state: BuilderState): string {
  const numbers = stepsOf(state).map((step) => Number(/^node_(\d+)$/.exec(step.id)?.[1] ?? 1))
  return `node_${Math.max(1, ...numbers) + 1}`
}

const newStep = (id: string, service: string, name: string): StepNode => ({
  id,
  service,
  name,
  params: {},
  on_missing: 'fail',
})

function mapSteps(state: BuilderState, id: string, change: (step: StepNode) => StepNode): BuilderState {
  const map = (list: StepNode[]) => list.map((step) => (step.id === id ? change(step) : step))
  return {
    ...state,
    trigger: state.trigger?.id === id ? change(state.trigger) : state.trigger,
    reactions: map(state.reactions),
    condition: state.condition && {
      ...state.condition,
      if_true: map(state.condition.if_true),
      if_false: map(state.condition.if_false),
    },
  }
}

export function builderReducer(state: BuilderState, action: BuilderAction): BuilderState {
  switch (action.type) {
    case 'info':
      return { ...state, [action.field]: action.value, dirty: true }
    case 'setTrigger':
      return {
        ...state,
        trigger: newStep('trigger', action.service, action.item),
        selected: 'trigger',
        dirty: true,
      }
    case 'removeTrigger':
      return { ...state, trigger: null, selected: null, dirty: true }
    case 'addReaction': {
      const step = newStep(nextId(state), action.service, action.item)
      const next = { ...state, selected: step.id, dirty: true }
      if (state.condition && state.target !== 'main')
        return {
          ...next,
          condition: { ...state.condition, [state.target]: [...state.condition[state.target], step] },
        }
      return { ...next, reactions: [...state.reactions, step] }
    }
    case 'addCondition':
      if (state.condition) return { ...state, selected: CONDITION_ID }
      return {
        ...state,
        condition: { id: CONDITION_ID, left: '', operator: 'equals', right: '', if_true: [], if_false: [] },
        selected: CONDITION_ID,
        target: 'if_true',
        dirty: true,
      }
    case 'param':
      return {
        ...mapSteps(state, action.id, (step) => ({
          ...step,
          params: { ...step.params, [action.field]: action.value },
        })),
        dirty: true,
      }
    case 'onMissing':
      return { ...mapSteps(state, action.id, (step) => ({ ...step, on_missing: action.value })), dirty: true }
    case 'conditionField':
      return state.condition
        ? { ...state, condition: { ...state.condition, [action.field]: action.value }, dirty: true }
        : state
    case 'remove': {
      if (action.id === CONDITION_ID) return { ...state, condition: null, selected: null, target: 'main', dirty: true }
      const keep = (list: StepNode[]) => list.filter((step) => step.id !== action.id)
      return {
        ...state,
        reactions: keep(state.reactions),
        condition: state.condition && {
          ...state.condition,
          if_true: keep(state.condition.if_true),
          if_false: keep(state.condition.if_false),
        },
        selected: null,
        dirty: true,
      }
    }
    case 'move': {
      const swap = (list: StepNode[]) => {
        const from = list.findIndex((step) => step.id === action.id)
        const to = from + action.direction
        if (from < 0 || to < 0 || to >= list.length) return list
        const copy = [...list]
        ;[copy[from], copy[to]] = [copy[to], copy[from]]
        return copy
      }
      return {
        ...state,
        reactions: swap(state.reactions),
        condition: state.condition && {
          ...state.condition,
          if_true: swap(state.condition.if_true),
          if_false: swap(state.condition.if_false),
        },
        dirty: true,
      }
    }
    case 'select':
      return { ...state, selected: action.id }
    case 'target':
      return { ...state, target: action.target }
    case 'saved':
      return { ...state, dirty: false }
    case 'reset':
      return action.state
  }
}

export function toDefinition(state: BuilderState): WorkflowDefinition | null {
  if (!state.trigger) return null
  return {
    name: state.name.trim(),
    description: state.description.trim(),
    trigger: state.trigger,
    reactions: state.reactions,
    condition: state.condition,
  }
}

export function catalogItem(catalog: CatalogService[], step: StepNode): CatalogItem | undefined {
  const service = catalog.find((entry) => entry.name === step.service)
  return service?.[step.id === 'trigger' ? 'actions' : 'reactions'].find((item) => item.name === step.name)
}

export interface KeyGroup {
  step: StepNode
  keys: string[]
}

export function availableKeys(state: BuilderState, id: string, catalog: CatalogService[]): KeyGroup[] {
  const before: StepNode[] = []
  const main = [...(state.trigger ? [state.trigger] : []), ...state.reactions]
  const index = main.findIndex((step) => step.id === id)
  if (index >= 0) before.push(...main.slice(0, index))
  else {
    before.push(...main)
    for (const branch of [state.condition?.if_true ?? [], state.condition?.if_false ?? []]) {
      const position = branch.findIndex((step) => step.id === id)
      if (position >= 0) before.push(...branch.slice(0, position))
    }
  }
  return before
    .map((step) => ({
      step,
      keys: (catalogItem(catalog, step)?.outputs ?? []).map((output) => `${step.id}.${output.name}`),
    }))
    .filter((group) => group.keys.length > 0)
}

const KEY_PATTERN = /\{\{\s*([\w.]+)\s*\}\}/g

export function usedKeys(text: string): string[] {
  return [...new Set([...text.matchAll(KEY_PATTERN)].map((match) => match[1]))]
}

export type BuilderErrors = Record<string, Record<string, string>>

interface Messages {
  required: string
  unknownKey: (key: string) => string
}

export function validateBuilder(state: BuilderState, catalog: CatalogService[], messages: Messages): BuilderErrors {
  const errors: BuilderErrors = {}
  const add = (id: string, field: string, message: string) => {
    errors[id] = { ...errors[id], [field]: errors[id]?.[field] ?? message }
  }
  if (!state.name.trim()) add('info', 'name', messages.required)
  for (const step of stepsOf(state)) {
    const known = new Set(availableKeys(state, step.id, catalog).flatMap((group) => group.keys))
    for (const field of catalogItem(catalog, step)?.fields ?? []) {
      const value = step.params[field.name] ?? ''
      if (field.required && !value.trim()) add(step.id, field.name, messages.required)
      const unknown = usedKeys(value).find((key) => !known.has(key))
      if (unknown) add(step.id, field.name, messages.unknownKey(`{{ ${unknown} }}`))
    }
  }
  if (state.condition) {
    if (!state.condition.left) add(CONDITION_ID, 'left', messages.required)
    if (!state.condition.right.trim()) add(CONDITION_ID, 'right', messages.required)
  }
  return errors
}

export function serverErrors(state: BuilderState, details: FieldError[]): BuilderErrors {
  const errors: BuilderErrors = {}
  for (const { loc, msg } of details) {
    const [, where, ...rest] = loc
    let id: string | undefined
    let path = rest
    if (where === 'name') id = 'info'
    else if (where === 'trigger') id = state.trigger?.id
    else if (where === 'reactions') {
      id = state.reactions[Number(rest[0])]?.id
      path = rest.slice(1)
    } else if (where === 'condition') {
      const branch = rest[0]
      if (branch === 'if_true' || branch === 'if_false') {
        id = state.condition?.[branch][Number(rest[1])]?.id
        path = rest.slice(2)
      } else id = CONDITION_ID
    }
    const field = where === 'name' ? 'name' : path[0] === 'params' ? String(path[1]) : String(path[0] ?? '_step')
    if (id) errors[id] = { ...errors[id], [field]: errors[id]?.[field] ?? msg }
    else errors._form = { ...errors._form, [String(loc.join('.'))]: msg }
  }
  return errors
}
