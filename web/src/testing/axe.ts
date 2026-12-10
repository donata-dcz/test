import axe from 'axe-core'
import { expect } from 'vitest'

export async function expectNoAxeViolations(container: Element): Promise<void> {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
  expect(result.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
}
