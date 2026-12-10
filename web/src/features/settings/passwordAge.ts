export function passwordAge(changedAt: string, language: string, now = Date.now()): string {
  const days = Math.max(0, Math.floor((now - Date.parse(changedAt)) / 86_400_000))
  return new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(-days, 'day')
}
