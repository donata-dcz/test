import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { SectionHeader } from '@/components/layout/SectionHeader'
import { Switch } from '@/components/ui/Switch'
import { serviceIcon } from '@/features/services'
import type { CatalogService } from '@/features/services/types'
import { workflowsApi } from '@/features/workflows/api'
import type { StepNode, Workflow } from '@/features/workflows/types'
import { formatRecent } from '@/utils/format'
import { catalogItem } from '../builderState'
import styles from './Builder.module.css'

export function ReadOnlyWorkflow({ workflow: initial, catalog }: { workflow: Workflow; catalog: CatalogService[] }) {
  const { t, i18n } = useTranslation()
  const [workflow, setWorkflow] = useState(initial)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function toggle(enabled: boolean) {
    setPending(true)
    setFailed(false)
    try {
      setWorkflow(await workflowsApi.setEnabled(workflow.id, enabled))
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  const row = (step: StepNode, label: string) => (
    <li key={step.id} className={styles.readRow}>
      <span className={styles.stepIcon} aria-hidden="true">
        <Icon name={serviceIcon(step.service)} size={20} />
      </span>
      <span className={styles.stepTitles}>
        <span className={styles.stepMeta}>{label}</span>
        <span className={styles.stepName}>{catalogItem(catalog, step)?.description ?? step.name}</span>
      </span>
    </li>
  )
  const run = workflow.last_run
  const condition = workflow.condition

  return (
    <div className={styles.readOnly}>
      <Link to="/workflows" className={styles.back}>
        <Icon name="chevron-right" size={16} className={styles.backIcon} />
        {t('builder.readOnly.back')}
      </Link>
      <h1 className={styles.readTitle}>{workflow.name}</h1>
      <div className={styles.readCard}>
        <span className={styles.stepTitles}>
          <span className={styles.stepName}>{t('builder.readOnly.active')}</span>
          {run && (
            <span className={run.status === 'failed' ? styles.readFailed : styles.stepMeta}>
              {t(run.status === 'failed' ? 'builder.readOnly.lastRunFailed' : 'builder.readOnly.lastRun', {
                time: formatRecent(run.started_at, i18n.language).toLocaleLowerCase(i18n.language),
              })}
            </span>
          )}
        </span>
        <Switch
          checked={workflow.enabled}
          disabled={pending}
          label={t('workflows.enable', { name: workflow.name })}
          onChange={(enabled) => void toggle(enabled)}
        />
      </div>
      {failed && (
        <Notice tone="danger" live="assertive">
          {t('workflows.toggleError')}
        </Notice>
      )}
      <Notice tone="warning" icon="alert-triangle">
        <strong className={styles.noticeTitle}>{t('builder.readOnly.editTitle')}</strong>
        {t('builder.readOnly.editText')}
      </Notice>
      <section className={styles.readSection} aria-labelledby="read-steps">
        <SectionHeader id="read-steps" title={t('builder.readOnly.steps')} />
        <ul className={styles.readList}>
          {row(workflow.trigger, t('builder.readOnly.trigger'))}
          {workflow.reactions.map((step) => row(step, t('builder.readOnly.reaction')))}
          {condition && (
            <li className={styles.readRow}>
              <span className={styles.stepIcon} aria-hidden="true">
                <Icon name="arrows-split-2" size={20} />
              </span>
              <span className={styles.stepTitles}>
                <span className={styles.stepMeta}>{t('builder.readOnly.condition')}</span>
                <span className={styles.stepName}>
                  {`{{ ${condition.left} }} ${t(`builder.operators.${condition.operator}`)} ${condition.right}`}
                </span>
              </span>
            </li>
          )}
          {condition?.if_true.map((step) => row(step, t('builder.chain.ifTrue')))}
          {condition?.if_false.map((step) => row(step, t('builder.chain.ifFalse')))}
        </ul>
      </section>
      <ButtonLink to={`/history?workflow=${workflow.id}`} variant="secondary" icon="history" fullWidth>
        {t('builder.readOnly.history')}
      </ButtonLink>
    </div>
  )
}
