import { describe, expect, it } from 'vitest'
import { localize } from '@/mocks/data/localize'
import { catalog as mockCatalog } from '@/mocks/data/catalog'
import { seedWorkflows } from '@/mocks/data/seed'
import type { CatalogService } from '@/features/services/types'
import {
  CONDITION_ID,
  availableKeys,
  builderReducer,
  initialState,
  serverErrors,
  usedKeys,
  validateBuilder,
} from './builderState'

const catalog = localize(mockCatalog, 'fr') as unknown as CatalogService[]
const withCondition = () => initialState(seedWorkflows().find((item) => item.id === 'w2'))
const messages = { required: 'obligatoire', unknownKey: (key: string) => `inconnue ${key}` }

describe('builderState', () => {
  it('numbers new reactions after the highest step and puts them in the chosen branch', () => {
    let state = initialState()
    state = builderReducer(state, { type: 'setTrigger', service: 'rss', item: 'new_item' })
    state = builderReducer(state, { type: 'addReaction', service: 'notion', item: 'create_page' })
    expect(state.reactions.map((step) => step.id)).toEqual(['node_2'])
    state = builderReducer(state, { type: 'addCondition' })
    state = builderReducer(state, { type: 'addReaction', service: 'discord', item: 'send_channel_message' })
    expect(state.condition?.if_true.map((step) => step.id)).toEqual(['node_3'])
    state = builderReducer(state, { type: 'target', target: 'if_false' })
    state = builderReducer(state, { type: 'addReaction', service: 'discord', item: 'send_channel_message' })
    expect(state.condition?.if_false.map((step) => step.id)).toEqual(['node_4'])
  })

  it('offers the outputs of earlier steps only, never those of the other branch', () => {
    const state = withCondition()
    expect(availableKeys(state, 'trigger', catalog)).toEqual([])
    const ifFalse = availableKeys(state, 'node_7', catalog).flatMap((group) => group.keys)
    expect(ifFalse).toContain('trigger.title')
    expect(ifFalse).toContain('node_3.url')
    expect(ifFalse.some((key) => key.startsWith('node_5'))).toBe(false)
    const second = availableKeys(state, 'node_6', catalog).flatMap((group) => group.keys)
    expect(second.some((key) => key.startsWith('node_5'))).toBe(true)
  })

  it('flags empty required fields and keys no earlier step publishes', () => {
    let state = withCondition()
    expect(validateBuilder(state, catalog, messages)).toEqual({})
    state = builderReducer(state, { type: 'param', id: 'node_2', field: 'content', value: '{{ trigger.assignee }}' })
    state = builderReducer(state, { type: 'param', id: 'node_3', field: 'database', value: ' ' })
    state = builderReducer(state, { type: 'conditionField', field: 'right', value: '' })
    expect(validateBuilder(state, catalog, messages)).toEqual({
      node_2: { content: 'inconnue {{ trigger.assignee }}' },
      node_3: { database: 'obligatoire' },
      [CONDITION_ID]: { right: 'obligatoire' },
    })
  })

  it('places the 422 errors of the server on the right step and field', () => {
    const state = withCondition()
    expect(
      serverErrors(state, [
        { loc: ['body', 'name'], msg: 'nom' },
        { loc: ['body', 'reactions', 1, 'params', 'title'], msg: 'titre' },
        { loc: ['body', 'condition', 'if_false', 0, 'params', 'body'], msg: 'corps' },
      ]),
    ).toEqual({ info: { name: 'nom' }, node_3: { title: 'titre' }, node_7: { body: 'corps' } })
  })

  it('reads the keys used in a text', () => {
    expect(usedKeys('A {{ trigger.title }} et {{node_2.url}} puis {{ trigger.title }}')).toEqual([
      'trigger.title',
      'node_2.url',
    ])
  })
})
