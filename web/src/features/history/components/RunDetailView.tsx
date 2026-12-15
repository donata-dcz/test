import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { CenteredMessage } from '@/components/layout/CenteredLayout'
import { SectionHeader } from '@/components/layout/SectionHeader'
import { ApiError } from '@/api/client'
import { ButtonLink } from '@/components/ui/Button'
import { CodeBlock } from '@/components/ui/CodeBlock'
import { Icon, type IconName } from '@/components/ui/Icon'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { RUN_TONES } from '@/features/workflows'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cx } from '@/utils/cx'
import { formatDate, formatDuration } from '@/utils/format'
import { historyApi } from '@/api/history'
import type { RunStep } from '../types'
import styles from './RunDetail.module.css'

const STEP_ICONS: Record<RunStep['status'], { icon: IconName; className: string }> = {
  success: { icon: 'circle-check', className: styles.iconSuccess },
  failed: { icon: 'circle-x', className: styles.iconFailed },
  not_run: { icon: 'clock', className: styles.iconNotRun },
}

export function RunDetailView({ runId }: { runId: string }) {
  const { t, i18n } = useTranslation()
  const run = useApiQuery((signal) => historyApi.get(runId, signal), [runId, i18n.language])
  const data = run.state.status === 'success' ? run.state.data : undefined
  useDocumentTitle(data ? t('run.title', { number: data.number }) : t('history.title'))

  if (run.state.status === 'loading') return <Skeleton rows={5} />
  if (run.state.status === 'error')
    return run.state.error instanceof ApiError && run.state.error.status === 404 ? (
      <CenteredMessage
        icon="alert-triangle"
        title={t('run.notFound')}
        actions={<ButtonLink to="/history">{t('run.back')}</ButtonLink>}
      />
    ) : (
      <LoadError error={run.state.error} onRetry={run.reload} />
    )

  const detail = run.state.data
  const clock = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(
      new Date(iso),
    )
  const dateTime = (iso: string) => `${formatDate(iso, i18n.language)}, ${clock(iso)}`

  const meta = (step: RunStep) => {
    if (step.kind === 'branch')
      return t(step.branch === 'true' ? 'run.branchTrue' : 'run.branchFalse', { count: step.size })
    return t(`run.kind.${step.kind}`, { service: step.service_title ?? '' })
  }
  const outcome = (step: RunStep) => {
    if (step.status !== 'not_run')
      return step.duration_ms === null ? '' : formatDuration(step.duration_ms, i18n.language)
    if (step.kind === 'condition') return t('run.notEvaluated')
    return step.kind === 'branch' ? t('run.notRunBranch') : t('run.notRun')
  }

  return (
    <div className={styles.page}>
      <nav aria-label={t('common.breadcrumb')} className={styles.breadcrumb}>
        <ol>
          <li>
            <Link to="/history">{t('run.back')}</Link>
          </li>
          <li aria-current="page">{t('run.title', { number: detail.number })}</li>
        </ol>
      </nav>
      <header className={styles.header}>
        <div className={styles.titles}>
          <h1 className={styles.title}>
            {t('run.title', { number: detail.number })}
            <StatusBadge tone={RUN_TONES[detail.status]} label={t(`status.${detail.status}`)} />
          </h1>
          <p className={styles.subtitle}>
            {t('run.subtitle', { workflow: detail.workflow_name, event: detail.event })}
          </p>
        </div>
        <ButtonLink
          to={`/workflows/${detail.workflow_id}/edit`}
          variant="secondary"
          icon="external-link"
          className={styles.open}
        >
          {t('run.openWorkflow')}
        </ButtonLink>
      </header>

      <dl className={styles.figures} aria-label={t('run.figures')}>
        <div className={styles.figure}>
          <dt>{t('run.start')}</dt>
          <dd>
            <span className={styles.wideOnly}>{dateTime(detail.started_at)}</span>
            <span className={styles.narrowOnly}>{clock(detail.started_at)}</span>
          </dd>
        </div>
        <div className={cx(styles.figure, styles.wideOnly)}>
          <dt>{t('run.end')}</dt>
          <dd>{detail.finished_at ? dateTime(detail.finished_at) : t('run.inProgress')}</dd>
        </div>
        <div className={styles.figure}>
          <dt>{t('run.duration')}</dt>
          <dd>
            {detail.duration_ms === null ? t('run.inProgress') : formatDuration(detail.duration_ms, i18n.language)}
          </dd>
        </div>
        <div className={styles.figure}>
          <dt>
            <span className={styles.wideOnly}>{t('run.steps')}</span>
            <span className={styles.narrowOnly}>{t('run.stepsShort')}</span>
          </dt>
          <dd>{t('run.stepsCount', { done: detail.steps_executed, total: detail.steps_total })}</dd>
        </div>
        <div className={cx(styles.figure, styles.narrowOnly)}>
          <dt>{t('run.date')}</dt>
          <dd>{formatDate(detail.started_at, i18n.language)}</dd>
        </div>
      </dl>

      <div className={styles.columns}>
        <section className={styles.steps} aria-labelledby="run-steps">
          <SectionHeader id="run-steps" title={t('run.stepsTitle')} />
          <ol className={styles.stepList}>
            {detail.steps.map((step) => (
              <li key={step.node_id} className={cx(styles.step, step.status === 'failed' && styles.failed)}>
                <div className={styles.stepHead}>
                  <Icon
                    name={STEP_ICONS[step.status].icon}
                    size={20}
                    label={t(`run.stepStatus.${step.status}`)}
                    className={STEP_ICONS[step.status].className}
                  />
                  <span className={styles.stepTitles}>
                    <span className={styles.stepMeta}>{meta(step)}</span>
                    <span className={styles.stepName}>{step.title}</span>
                  </span>
                  <code className={styles.stepId}>{step.node_id}</code>
                  <span className={styles.outcome}>{outcome(step)}</span>
                </div>
                {step.data.length > 0 && step.status !== 'not_run' && (
                  <div className={styles.data}>
                    <h3 className={styles.dataTitle}>
                      {step.kind === 'trigger' ? t('run.published') : t('run.input')}
                    </h3>
                    <CodeBlock
                      label={t('run.dataOf', {
                        what: step.kind === 'trigger' ? t('run.published') : t('run.input'),
                        step: step.node_id,
                      })}
                      entries={step.data}
                    />
                  </div>
                )}
                {step.error && (
                  <Notice tone="danger" icon="alert-triangle">
                    {step.error}
                  </Notice>
                )}
              </li>
            ))}
          </ol>
        </section>
        <aside className={styles.aside}>
          {detail.explanation.length > 0 && (
            <section className={styles.panel} aria-labelledby="run-explanation">
              <h2 id="run-explanation" className={styles.panelTitle}>
                {t('run.explanation')}
              </h2>
              {detail.explanation.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          )}
          <section className={styles.panel} aria-labelledby="run-origin">
            <h2 id="run-origin" className={styles.panelTitle}>
              {t('run.origin')}
            </h2>
            <dl className={styles.origin}>
              <div>
                <dt>{t('run.source')}</dt>
                <dd>{detail.origin.source}</dd>
              </div>
              <div>
                <dt>{t('run.identifier')}</dt>
                <dd>{detail.origin.identifier}</dd>
              </div>
              <div>
                <dt>{t('run.receivedAt')}</dt>
                <dd>{dateTime(detail.origin.received_at)}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
      <ButtonLink
        to={`/workflows/${detail.workflow_id}/edit`}
        variant="secondary"
        icon="external-link"
        fullWidth
        className={styles.openBottom}
      >
        {t('run.openWorkflow')}
      </ButtonLink>
    </div>
  )
}
