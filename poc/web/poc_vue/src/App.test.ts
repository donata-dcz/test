import { flushPromises, mount } from '@vue/test-utils'
import axe from 'axe-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import about from '../public/about.json'
import App from './App.vue'
import i18n from './i18n'

beforeEach(() => {
  i18n.global.locale.value = 'en'
  vi.stubGlobal('fetch', () => Promise.resolve({ json: () => Promise.resolve(about) }))
})

async function mounted() {
  const w = mount(App, { global: { plugins: [i18n] }, attachTo: document.body })
  await flushPromises()
  return w
}

describe('PoC', () => {
  it('builds the choices from the catalogue and shows the automation', async () => {
    const w = await mounted()
    await w.get('#action').setValue('github.issue_assigned')
    await w.get('#reaction').setValue('notion.create_task')
    expect(w.get('[role=status]').text()).toContain('when "an issue is assigned to me (GitHub)", then "create a task (Notion)"')
    w.unmount()
  })

  it('switches to French', async () => {
    const w = await mounted()
    await w.get('#lang').setValue('fr')
    expect(w.get('label[for=action]').text()).toBe('Quand ceci arrive (Action)')
    w.unmount()
  })

  it('has no automatic accessibility violation (contrast is not measurable in jsdom)', async () => {
    const w = await mounted()
    const r = await axe.run(w.element as HTMLElement, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.html).join(' | '))).toEqual([])
    w.unmount()
  })
})
