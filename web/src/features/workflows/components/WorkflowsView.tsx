import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { KeyFigure, PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { SearchInput } from '@/components/ui/SearchInput'
import { Skeleton } from '@/components/ui/Skeleton'
import { servicesApi } from '@/api/services'
import { useCatalog } from '@/features/services'
import { useApiQuery } from '@/hooks/useApiQuery'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import { formatNumber } from '@/utils/format'
import { workflowsApi } from '@/api/workflows'
import type { Workflow } from '../types'
import { byLastRun, workflowServiceTitles } from '../workflowServices'
import { DeleteWorkflowDialog } from './DeleteWorkflowDialog'
import { WorkflowsEmpty } from './WorkflowsEmpty'
import { WorkflowSettingsDialog } from './WorkflowSettingsDialog'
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
  const { state } = useLocation()
  const navigate = useNavigate()
  const created = (state as { created?: string } | null)?.created
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(() =>
    created ? { tone: 'success', text: t('workflows.created', { name: created }) } : null,
  )
  useEffect(() => {
    if (created) void navigate('.', { replace: true, state: null })
  }, [created, navigate])
  const [settings, setSettings] = useState<Workflow | null>(null)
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
      <PageHeader
        title={t('workflows.title')}
        description={description}
        aside={
          isTablet && (
            <>
              {aside}
              <ButtonLink to="/workflows/new" icon="plus">
                {t('workflows.new')}
              </ButtonLink>
            </>
          )
        }
      />
      {!isTablet && (
        <ButtonLink to="/workflows/new" icon="plus" fullWidth>
          {t('workflows.new')}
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

  const healthy = health.state.data?.status === 'ok' && health.state.data.checks?.database === 'ok'
  const healthLine = health.state.status !== 'loading' && (
    <span className={styles.health}>
      <span className={styles.healthDot} data-status={healthy ? 'ok' : 'degraded'} aria-hidden="true" />
      <output>{t(healthy ? 'workflows.healthOk' : 'workflows.healthDegraded')}</output>
      {!healthy && (
        <Button variant="ghost" onClick={health.reload}>
          {t('common.retry')}
        </Button>
      )}
    </span>
  )
  const { items, stats } = list.state.data
  if (items.length === 0)
    return (
      <>
        {header(
          <span className={styles.summary}>
            {t('workflows.empty.summary')}
            {healthLine}
          </span>,
        )}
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
              to="/history?period=7d"
              value={formatNumber(stats.runs_this_week, i18n.language)}
              label={t('workflows.runsThisWeek', { count: stats.runs_this_week })}
            />
            <KeyFigure
              to="/history?status=failed&period=24h"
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
            onSettings={setSettings}
          />
        )}
      </section>
      {settings && (
        <WorkflowSettingsDialog
          workflow={settings}
          onClose={() => setSettings(null)}
          onDelete={() => {
            setSettings(null)
            setToDelete(settings)
          }}
          onSaved={(updated) => {
            list.setData((data) => ({
              ...data,
              items: data.items.map((item) => (item.id === updated.id ? updated : item)),
            }))
            setSettings(null)
            setMessage({ tone: 'success', text: t('builder.saved') })
          }}
        />
      )}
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
