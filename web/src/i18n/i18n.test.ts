import { describe, expect, it } from 'vitest'
import i18n, { LANGUAGE_STORAGE_KEY } from '@/i18n'

describe('i18n', () => {
  it('uses French by default', () => {
    expect(i18n.options.fallbackLng).toEqual(['fr'])
  })

  it('updates <html lang> and remembers the choice when the language changes', async () => {
    await i18n.changeLanguage('en')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')

    await i18n.changeLanguage('fr')
    expect(document.documentElement.lang).toBe('fr')
  })
})
