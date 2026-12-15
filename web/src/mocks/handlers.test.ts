import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { historyApi } from '@/api/history'
import { servicesApi } from '@/api/services'
import { workflowsApi } from '@/api/workflows'
import { allSteps } from '@/features/workflows/workflowServices'
import { openSession } from './db'

const usedBy = async (service: string) => {
  const { items } = await workflowsApi.list()
  return items.filter((workflow) => allSteps(workflow).some((step) => step.service === service))
}

beforeEach(() => openSession('u1'))
afterEach(() => document.documentElement.removeAttribute('lang'))

describe('mock API', () => {
  it('lists the workflows of a service again after it is reconnected', async () => {
    const expected = (await usedBy('notion')).map(({ id, name }) => ({ id, name }))
    expect(expected.length).toBeGreaterThan(0)
    await servicesApi.disconnect('notion')
    const { authorization_url } = await servicesApi.connect('notion')
    const state = new URL(authorization_url).searchParams.get('state') ?? ''
    const reconnected = await servicesApi.callback('notion', 'mock-code', state)
    expect(reconnected.workflows).toEqual(expected)
    const listed = (await servicesApi.connections()).find((connection) => connection.service === 'notion')
    expect(listed?.workflows).toEqual(expected)
  })

  it('pauses the workflows of a service whose access expired', async () => {
    const expired = (await servicesApi.connections()).find((connection) => connection.status === 'expired')
    const workflows = await usedBy(expired?.service ?? '')
    expect(workflows.length).toBeGreaterThan(0)
    for (const workflow of workflows) {
      expect(workflow.enabled).toBe(false)
      expect(workflow.disabled_at).toBe(expired?.expired_at)
    }
    expect((await workflowsApi.list()).items.some((workflow) => workflow.enabled)).toBe(true)
  })

  it('answers system texts in the requested language', async () => {
    document.documentElement.lang = 'en'
    const failed = (await workflowsApi.list()).items.find((workflow) => workflow.last_run?.status === 'failed')
    expect(failed?.last_run?.error).toBe('Discord returned 429')
    const run = await historyApi.get(failed?.last_run?.id ?? '')
    expect(run.explanation[0]).toMatch(/^Discord refused the message/)
    expect(run.steps.find((step) => step.error)?.error).toMatch(/^Discord returned 429 Too Many Requests/)
  })
})
