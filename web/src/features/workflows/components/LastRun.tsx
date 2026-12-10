import { useTranslation } from 'react-i18next'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDate, formatRecent } from '@/utils/format'
import { RUN_TONES } from '../runStatus'
import type { Workflow } from '../types'
import styles from './WorkflowTable.module.css'

export function LastRun({ workflow, compact = false }: { workflow: Workflow; compact?: boolean }) {
  const { t, i18n } = useTranslation()
  if (!workflow.enabled)
    return (
      <span className={styles.lastRun}>
        <StatusBadge tone="neutral" label={t('status.inactive')} />
        <span className={styles.date}>
          {workflow.disabled_at
            ? t('workflows.disabledOn', { date: formatDate(workflow.disabled_at, i18n.language) })
            : ''}
        </span>
      </span>
    )
  const run = workflow.last_run
  if (!run) return <span className={styles.date}>{t('workflows.never')}</span>
  const time = formatRecent(run.started_at, i18n.language)
  return (
    <span className={styles.lastRunBlock}>
      <span className={styles.lastRun}>
        <StatusBadge tone={RUN_TONES[run.status]} label={t(`status.${run.status}`)} />
        <span className={run.error && compact ? styles.error : styles.date}>
          {run.error && compact ? t('workflows.lastRunWithError', { time, error: run.error }) : time}
        </span>
      </span>
      {run.error && !compact && <span className={styles.error}>{run.error}</span>}
    </span>
  )
}
