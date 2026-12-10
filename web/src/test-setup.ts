import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import i18n from '@/i18n'
import { resetDb } from '@/mocks/db'
import { server } from '@/testing/server'
import { setViewport } from '@/testing/viewport'

setViewport(null)

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())

beforeEach(async () => {
  localStorage.clear()
  resetDb()
  await i18n.changeLanguage('fr')
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  setViewport(null)
})
