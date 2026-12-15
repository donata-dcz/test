import { settingsApi } from '@/api/settings'

export async function downloadExport(now = new Date()): Promise<string> {
  const data = await settingsApi.exportData()
  const file = `area-export-${now.toISOString().slice(0, 10)}.json`
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = file
  link.click()
  URL.revokeObjectURL(url)
  return file
}
