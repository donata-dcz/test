import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { Icon } from '@/components/ui/Icon'
import { LoadError } from '@/components/ui/LoadError'
import { SearchInput } from '@/components/ui/SearchInput'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Select } from '@/components/ui/TextField'
import { RUN_TONES } from '@/features/workflows'
import { useApiQuery } from '@/hooks/useApiQuery'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import { cx } from '@/utils/cx'
import { formatDuration, formatRunTime } from '@/utils/format'
import { historyApi, RUN_PAGE_SIZE } from '@/api/history'
import type { RunPeriod, RunStatusFilter, RunSummary } from '../types'
import styles from './History.module.css'

const STATUSES: RunStatusFilter[] = ['all', 'failed', 'success']
const PERIODS: RunPeriod[] = ['24h', '7d', '30d']

export function HistoryView() {
  const { t, i18n } = useTranslation()
  const isTablet = useMediaQuery(MEDIA.tablet)
  const [params, setParams] = useSearchParams()
  const status = (STATUSES as string[]).includes(params.get('status') ?? '')
    ? (params.get('status') as RunStatusFilter)
    : 'all'
  const period = (PERIODS as string[]).includes(params.get('period') ?? '') ? (params.get('period') as RunPeriod) : '7d'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const search = params.get('q') ?? ''
  const workflow = params.get('workflow') ?? undefined
  const [typed, setTyped] = useState(search)

  const update = (changes: Record<string, string | null>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        }
        if (!('page' in changes)) next.delete('page')
        return next
      },
      { replace: true },
    )

  const commitSearch = useEffectEvent((value: string) => {
    if (value !== search) update({ q: value || null })
  })
  useEffect(() => {
    const timer = window.setTimeout(() => commitSearch(typed.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [typed])

  const runs = useApiQuery(
    (signal) => historyApi.list({ search, status, period, page, workflow }, signal),
    [search, status, period, page, workflow, i18n.language],
  )
  const filtered = Boolean(search || status !== 'all' || period !== '7d' || workflow)

  const plainHeader = (
    <PageHeader title={t('history.title')} description={isTablet ? t('history.intro') : t('history.introShort')} />
  )

  const time = (run: RunSummary, seconds = true) =>
    formatRunTime(
      run.started_at,
      i18n.language,
      { today: t('time.today'), yesterday: t('time.yesterday') },
      { seconds },
    )

  const columns: DataTableColumn<RunSummary>[] = [
    {
      key: 'run',
      header: t('history.columns.run'),
      className: styles.runColumn,
      render: (run) => (
        <Link to={`/history/${run.id}`} className={styles.runLink}>
          <span className="visuallyHidden">{t('history.openRunPrefix')} </span>
          {t('history.runNumber', { number: run.number })}
        </Link>
      ),
    },
    {
      key: 'workflow',
      header: t('history.columns.workflow'),
      render: (run) => <span className={styles.strong}>{run.workflow_name}</span>,
    },
    { key: 'event', header: t('history.columns.event'), hideOnTablet: true, render: (run) => run.event },
    {
      key: 'start',
      header: t('history.columns.start'),
      render: (run) => <span className={styles.muted}>{time(run)}</span>,
    },
    {
      key: 'duration',
      header: t('history.columns.duration'),
      render: (run) => (
        <span className={styles.muted}>
          {run.duration_ms === null ? '' : formatDuration(run.duration_ms, i18n.language)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('history.columns.status'),
      render: (run) => <StatusBadge tone={RUN_TONES[run.status]} label={t(`status.${run.status}`)} />,
    },
    {
      key: 'open',
      header: t('history.columns.run'),
      hideHeader: true,
      className: styles.chevronColumn,
      render: () => <Icon name="chevron-right" size={18} />,
    },
  ]

  const statusSelect = (
    <Select
      variant="pill"
      hideLabel
      label={t('history.status')}
      value={status}
      options={STATUSES.map((value) => ({ value, label: t(`history.statusOptions.${value}`) }))}
      onChange={(value) => update({ status: value === 'all' ? null : value })}
    />
  )
  const periodSelect = (
    <Select
      variant="pill"
      hideLabel
      label={t('history.period')}
      value={period}
      options={PERIODS.map((value) => ({ value, label: t(`history.periodOptions.${value}`) }))}
      onChange={(value) => update({ period: value === '7d' ? null : value })}
    />
  )
  const searchField = (
    <SearchInput
      collapsible
      label={t('history.search')}
      placeholder={isTablet ? t('history.search') : t('history.searchShort')}
      value={typed}
      onChange={(event) => setTyped(event.target.value)}
    />
  )
  const filters = isTablet ? (
    <fieldset className={styles.filters}>
      <legend className="visuallyHidden">{t('history.filters')}</legend>
      {searchField}
      {statusSelect}
      {periodSelect}
    </fieldset>
  ) : (
    <fieldset className={styles.mobileFilters}>
      <legend className="visuallyHidden">{t('history.filters')}</legend>
      {searchField}
      <div className={styles.chips}>
        {(['all', 'failed'] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={cx(styles.chip, status === value && styles.chipActive)}
            aria-pressed={status === value}
            onClick={() => update({ status: value === 'all' ? null : value })}
          >
            {t(`history.statusChips.${value}`)}
          </button>
        ))}
        {periodSelect}
      </div>
    </fieldset>
  )
  const header = (
    <PageHeader
      title={t('history.title')}
      description={isTablet ? t('history.intro') : t('history.introShort')}
      aside={isTablet && filters}
    />
  )
  const topFilters = isTablet ? null : filters

  if (runs.state.status === 'loading')
    return (
      <>
        {header}
        {topFilters}
        <Skeleton rows={6} />
      </>
    )
  if (runs.state.status === 'error')
    return (
      <>
        {header}
        {topFilters}
        <LoadError error={runs.state.error} onRetry={runs.reload} />
      </>
    )

  const { items, total } = runs.state.data
  if (total === 0 && !filtered)
    return (
      <>
        {plainHeader}
        <EmptyState
          icon="history"
          title={t('history.empty.title')}
          description={t('history.empty.text')}
          actions={
            <ButtonLink to="/workflows" variant="secondary">
              {t('history.empty.action')}
            </ButtonLink>
          }
        />
      </>
    )

  const workflowName = items[0]?.workflow_name ?? workflow
  const from = (page - 1) * RUN_PAGE_SIZE + 1
  const to = Math.min(page * RUN_PAGE_SIZE, total)
  return (
    <>
      {header}
      {topFilters}
      {workflow && (
        <p className={styles.activeFilter}>
          <span>{t('history.workflowFilter', { name: workflowName })}</span>
          <Button
            variant="ghost"
            icon="x"
            iconOnly
            aria-label={t('history.removeWorkflowFilter', { name: workflowName })}
            onClick={() => update({ workflow: null })}
          />
        </p>
      )}
      <output className="visuallyHidden">{total > 0 && t('history.range', { from, to, total })}</output>
      {items.length === 0 ? (
        <div className={styles.noMatch}>
          <p>{t('history.noMatch')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setTyped('')
              setParams(new URLSearchParams(), { replace: true })
            }}
          >
            {t('history.resetFilters')}
          </Button>
        </div>
      ) : (
        <DataTable
          caption={t('history.caption')}
          columns={columns}
          rows={items}
          getRowKey={(run) => run.id}
          getRowClassName={(run) => (run.status === 'failed' ? styles.failedRow : undefined)}
          renderCard={(run) => (
            <Link to={`/history/${run.id}`} className={cx(styles.card, run.status === 'failed' && styles.failedCard)}>
              <span className={styles.cardText}>
                <span className={styles.cardTop}>
                  <span className={styles.number}>{t('history.runNumber', { number: run.number })}</span>
                  <StatusBadge tone={RUN_TONES[run.status]} label={t(`status.${run.status}`)} />
                </span>
                <span className={styles.strong}>{run.workflow_name}</span>
                <span className={styles.muted}>{time(run, false)}</span>
              </span>
              <Icon name="chevron-right" size={18} />
            </Link>
          )}
          footer={
            total > RUN_PAGE_SIZE || page > 1 ? (
              <nav className={styles.pagination} aria-label={t('history.pagination')}>
                <span>{t('history.range', { from, to, total })}</span>
                <span className={styles.pages}>
                  <Button
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => update({ page: page - 1 > 1 ? String(page - 1) : null })}
                  >
                    {t('history.previous')}
                  </Button>
                  <Button variant="secondary" disabled={to >= total} onClick={() => update({ page: String(page + 1) })}>
                    {t('history.next')}
                  </Button>
                </span>
              </nav>
            ) : (
              <span>{t('history.range', { from, to, total })}</span>
            )
          }
        />
      )}
    </>
  )
}
