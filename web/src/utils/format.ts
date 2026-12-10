export function formatDate(date: Date | string, language: string): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date))
}

export function formatDateTime(date: Date | string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatNumber(value: number, language: string): string {
  return new Intl.NumberFormat(language).format(value)
}

export function formatDuration(milliseconds: number, language: string): string {
  const seconds = milliseconds / 1000
  if (seconds < 60) {
    return new Intl.NumberFormat(language, {
      style: 'unit',
      unit: 'second',
      unitDisplay: 'narrow',
      maximumFractionDigits: 1,
    })
      .format(seconds)
      .replace(/(\d)s$/, '$1 s')
  }
  return new Intl.NumberFormat(language, { style: 'unit', unit: 'minute', maximumFractionDigits: 0 }).format(
    seconds / 60,
  )
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1)

export function formatRelative(date: Date | string, language: string, now = Date.now()): string {
  const seconds = Math.round((new Date(date).getTime() - now) / 1000)
  const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto', style: 'short' })
  const abs = Math.abs(seconds)
  if (abs < 60) return capitalize(format.format(seconds, 'second'))
  if (abs < 3600) return capitalize(format.format(Math.round(seconds / 60), 'minute'))
  if (abs < 86_400) return capitalize(format.format(Math.round(seconds / 3600), 'hour'))
  return capitalize(format.format(Math.round(seconds / 86_400), 'day'))
}

export function formatRecent(date: Date | string, language: string, now = Date.now()): string {
  return now - new Date(date).getTime() < 7 * 86_400_000
    ? formatRelative(date, language, now)
    : formatDate(date, language)
}

export function formatRunTime(
  date: Date | string,
  language: string,
  labels: { today: string; yesterday: string },
  options: { seconds?: boolean; now?: Date } = {},
): string {
  const value = new Date(date)
  const now = options.now ?? new Date()
  const time = new Intl.DateTimeFormat(language, {
    hour: '2-digit',
    minute: '2-digit',
    ...(options.seconds === false ? {} : { second: '2-digit' }),
  }).format(value)
  const startOfDay = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(value)) / 86_400_000)
  let day: string
  if (days === 0) day = labels.today
  else if (days === 1) day = labels.yesterday
  else if (days > 1 && days < 7) day = capitalize(new Intl.DateTimeFormat(language, { weekday: 'long' }).format(value))
  else day = formatDate(value, language)
  return `${day}, ${time}`
}
