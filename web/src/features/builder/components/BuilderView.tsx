import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { CenteredMessage } from '@/components/layout/CenteredLayout'
import { ButtonLink } from '@/components/ui/Button'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { servicesApi, useCatalog } from '@/features/services'
import { workflowsApi } from '@/features/workflows/api'
import { ApiError } from '@/api/client'
import { useApiQuery } from '@/hooks/useApiQuery'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import { BuilderEditor } from './BuilderEditor'
import { ReadOnlyWorkflow } from './ReadOnlyWorkflow'
import styles from './Builder.module.css'

export function BuilderView({ workflowId }: { workflowId?: string }) {
  const { t } = useTranslation()
  const location = useLocation()
  const desktop = useMediaQuery(MEDIA.desktop)
  const catalog = useCatalog()
  const connections = useApiQuery((signal) => servicesApi.connections(signal), [])
  const workflow = useApiQuery(
    (signal) => (workflowId ? workflowsApi.get(workflowId, signal) : Promise.resolve(undefined)),
    [workflowId],
  )
  const loaded = workflow.state.status === 'success' ? workflow.state.data : undefined
  useDocumentTitle(loaded?.name ?? t('builder.newTitle'))

  if (!workflowId && !desktop)
    return (
      <div className={styles.readOnly}>
        <h1 className={styles.readTitle}>{t('builder.newTitle')}</h1>
        <Notice tone="warning">
          <strong className={styles.noticeTitle}>{t('builder.readOnly.createTitle')}</strong>
          {t('builder.readOnly.createText')}
        </Notice>
        <ButtonLink to="/workflows" variant="secondary" fullWidth>
          {t('builder.readOnly.back')}
        </ButtonLink>
      </div>
    )

  const states = [catalog.state, connections.state, workflow.state]
  const failure = states.find((state) => state.status === 'error')
  if (failure?.status === 'error') {
    if (failure.error instanceof ApiError && failure.error.status === 404)
      return (
        <CenteredMessage
          icon="alert-triangle"
          title={t('builder.notFound')}
          actions={<ButtonLink to="/workflows">{t('builder.readOnly.back')}</ButtonLink>}
        />
      )
    return (
      <LoadError
        error={failure.error}
        onRetry={() => {
          catalog.reload()
          connections.reload()
          workflow.reload()
        }}
      />
    )
  }
  if (
    catalog.state.status !== 'success' ||
    connections.state.status !== 'success' ||
    workflow.state.status !== 'success'
  )
    return <Skeleton rows={4} />

  const services = catalog.state.data
  if (loaded && !desktop) return <ReadOnlyWorkflow workflow={loaded} catalog={services} />

  const connected = new Set(
    connections.state.data.filter((item) => item.status === 'connected').map((item) => item.service),
  )
  const usable = services.filter((service) => service.auth === 'none' || connected.has(service.name))
  return (
    <BuilderEditor
      key={loaded?.id ?? 'new'}
      workflow={loaded}
      catalog={services}
      usable={usable}
      savedAt={(location.state as { savedAt?: string } | null)?.savedAt}
    />
  )
}
