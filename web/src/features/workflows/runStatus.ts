import type { RunStatus } from './types'

export const RUN_TONES: Record<RunStatus, 'success' | 'danger' | 'neutral' | 'warning'> = {
  success: 'success',
  failed: 'danger',
  skipped: 'neutral',
  running: 'warning',
}
