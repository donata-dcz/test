export type Lang = 'fr' | 'en'
export type Text = { fr: string; en: string }

export const L = (fr: string, en: string): Text => ({ fr, en })

export function langOf(request: Request): Lang {
  return request.headers.get('Accept-Language')?.startsWith('en') ? 'en' : 'fr'
}

export function localize<T>(value: T, lang: Lang): unknown {
  if (Array.isArray(value)) return value.map((item) => localize(item, lang))
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 2 && 'fr' in value && 'en' in value) return (value as Text)[lang]
    return Object.fromEntries(entries.map(([key, item]) => [key, localize(item, lang)]))
  }
  return value
}
