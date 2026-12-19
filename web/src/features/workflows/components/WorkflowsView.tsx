import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, ButtonLink } from '@/components/ui/Button'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { SearchInput } from '@/components/ui/SearchInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Skeleton } from '@/components/ui/Skeleton'
import { useCatalog } from '@/features/services'
import { useApiQuery } from '@/hooks/useApiQuery'
import { workflowsApi } from '@/api/workflows'
import type { Workflow } from '../types'
import { byLastRun, workflowServiceTitles } from '../workflowServices'
import { DeleteWorkflowDialog } from './DeleteWorkflowDialog'
import { WorkflowsEmpty } from './WorkflowsEmpty'
import { WorkflowSettingsDialog } from './WorkflowSettingsDialog'
import { WorkflowTable } from './WorkflowTable'
import styles from './WorkflowsView.module.css'

export function WorkflowsView() {
  const { t } = useTranslation()
  const list = useApiQuery((signal) => workflowsApi.list(signal), [])
  const catalog = useCatalog()
  const health = useApiQuery((signal) => workflowsApi.health(signal), [])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'failed'>('all')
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

  const header = (aside?: ReactNode) => (
    <PageHeader
      title={t('workflows.title')}
      aside={
        <>
          {aside}
          <ButtonLink to="/workflows/new" icon="plus">
            {t('workflows.new')}
          </ButtonLink>
        </>
      }
    />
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

  const { items } = list.state.data
  if (items.length === 0)
    return (
      <>
        {header()}
        <WorkflowsEmpty />
      </>
    )

  const degraded =
    health.state.status !== 'loading' &&
    !(health.state.data?.status === 'ok' && health.state.data.checks?.database === 'ok')
  const query = search.trim().toLowerCase()
  const visible = items
    .filter((item) => filter === 'all' || (filter === 'active' ? item.enabled : item.last_run?.status === 'failed'))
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
      placeholder={t('workflows.searchPlaceholder')}
      value={search}
      onChange={(event) => setSearch(event.target.value)}
    />
  )

  return (
    <>
      {header(searchField)}
      <SegmentedControl
        className={styles.filter}
        label={t('workflows.filter.label')}
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('workflows.filter.all') },
          { value: 'active', label: t('workflows.filter.active') },
          { value: 'failed', label: t('workflows.filter.failed') },
        ]}
      />
      <div aria-live="polite" className={styles.message}>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {degraded && (
          <Notice tone="warning">
            {t('workflows.healthDegraded')}{' '}
            <Button variant="ghost" onClick={health.reload}>
              {t('common.retry')}
            </Button>
          </Notice>
        )}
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
