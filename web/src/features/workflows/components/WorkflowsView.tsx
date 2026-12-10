import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyFigure, PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { SearchInput } from '@/components/ui/SearchInput'
import { Skeleton } from '@/components/ui/Skeleton'
import { servicesApi, useCatalog } from '@/features/services'
import { useApiQuery } from '@/hooks/useApiQuery'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import { formatNumber, formatRelative } from '@/utils/format'
import { workflowsApi } from '../api'
import type { Workflow } from '../types'
import { byLastRun, workflowServiceTitles } from '../workflowServices'
import { DeleteWorkflowDialog } from './DeleteWorkflowDialog'
import { WorkflowsEmpty } from './WorkflowsEmpty'
import { WorkflowTable } from './WorkflowTable'
import styles from './WorkflowsView.module.css'

export function WorkflowsView() {
  const { t, i18n } = useTranslation()
  const isTablet = useMediaQuery(MEDIA.tablet)
  const list = useApiQuery((signal) => workflowsApi.list(signal), [])
  const catalog = useCatalog()
  const health = useApiQuery((signal) => workflowsApi.health(signal), [])
  const [search, setSearch] = useState('')
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [toDelete, setToDelete] = useState<Workflow | null>(null)

  const services = catalog.state.status === 'success' ? catalog.state.data : []
  const serviceTitles = (workflow: Workflow) => workflowServiceTitles(workflow, services)

  async function toggle(workflow: Workflow, enabled: boolean) {
    setPendingIds((ids) => new Set(ids).add(workflow.id))
    setMessage(null)
    try {
      const updated = await workflowsApi.setEnabled(workflow.id, enabled)
      list.setData((data) => ({ ...data, items: data.items.map((item) => (item.id === updated.id ? updated : item)) }))
      setMessage({
        tone: 'success',
        text: t(enabled ? 'workflows.toggledOn' : 'workflows.toggledOff', { name: workflow.name }),
      })
    } catch {
      setMessage({ tone: 'danger', text: t('workflows.toggleError') })
    } finally {
      setPendingIds((ids) => {
        const next = new Set(ids)
        next.delete(workflow.id)
        return next
      })
    }
  }

  const header = (description?: ReactNode, aside?: ReactNode) => (
    <>
      <PageHeader title={t('workflows.title')} description={description} aside={aside} />
      {!isTablet && (
        <ButtonLink to="/workflows/new" icon="plus" fullWidth>
          {t('nav.createWorkflow')}
        </ButtonLink>
      )}
    </>
  )

  if (list.state.status === 'loading')
    return (
      <>
        {header()}
        <Skeleton rows={5} />
      </>
    )
  if (list.state.status === 'error')
    return (
      <>
        {header()}
        <LoadError error={list.state.error} onRetry={list.reload} />
      </>
    )

  const { items, stats } = list.state.data
  if (items.length === 0)
    return (
      <>
        {header(t('workflows.empty.summary'))}
        <EmptyWithConnections />
      </>
    )

  const active = items.filter((item) => item.enabled).length
  const query = search.trim().toLowerCase()
  const visible = items
    .filter(
      (item) =>
        !query ||
        item.name.toLowerCase().includes(query) ||
        serviceTitles(item).some((title) => title.toLowerCase().includes(query)),
    )
    .sort(byLastRun)

  const healthLine = health.state.status === 'success' && (
    <span className={styles.health}>
      <span className={styles.healthDot} data-status={health.state.data.status} aria-hidden="true" />
      {t(health.state.data.status === 'ok' ? 'workflows.healthOk' : 'workflows.healthDegraded', {
        time: formatRelative(health.state.data.checked_at, i18n.language).toLocaleLowerCase(i18n.language),
      })}
    </span>
  )
  const searchField = (
    <SearchInput
      collapsible
      label={t('workflows.search')}
      placeholder={isTablet ? t('workflows.searchPlaceholder') : t('workflows.searchPlaceholderMobile')}
      value={search}
      onChange={(event) => setSearch(event.target.value)}
    />
  )

  return (
    <>
      {header(
        <span className={styles.summary}>
          <span>
            {isTablet
              ? t('workflows.summary', { total: items.length, active })
              : t('workflows.summaryMobile', { total: items.length, active, failures: stats.failures_24h })}
          </span>
          {healthLine}
        </span>,
        isTablet && (
          <>
            <KeyFigure
              value={formatNumber(stats.runs_this_week, i18n.language)}
              label={t('workflows.runsThisWeek', { count: stats.runs_this_week })}
            />
            <KeyFigure
              value={formatNumber(stats.failures_24h, i18n.language)}
              label={t('workflows.failures24h', { count: stats.failures_24h })}
              tone={stats.failures_24h > 0 ? 'danger' : undefined}
            />
            {searchField}
          </>
        ),
      )}
      {!isTablet && searchField}
      <div aria-live="polite" className={styles.message}>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
      <section className={styles.section} aria-label={t('workflows.all')}>
        {visible.length === 0 ? (
          <div className={styles.noResult}>
            <p>{t('workflows.noResult', { query: search.trim() })}</p>
            <Button variant="secondary" onClick={() => setSearch('')}>
              {t('workflows.clearSearch')}
            </Button>
          </div>
        ) : (
          <WorkflowTable
            workflows={visible}
            serviceTitles={serviceTitles}
            pendingIds={pendingIds}
            onToggle={(workflow, enabled) => void toggle(workflow, enabled)}
            onDelete={setToDelete}
          />
        )}
      </section>
      <DeleteWorkflowDialog
        workflow={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={(deleted) => {
          setToDelete(null)
          list.setData((data) => ({ ...data, items: data.items.filter((item) => item.id !== deleted.id) }))
          setMessage({ tone: 'success', text: t('workflows.delete.done', { name: deleted.name }) })
        }}
      />
    </>
  )
}

function EmptyWithConnections() {
  const connections = useApiQuery((signal) => servicesApi.connections(signal), [])
  return <WorkflowsEmpty hasConnection={connections.state.status === 'success' && connections.state.data.length > 0} />
}
