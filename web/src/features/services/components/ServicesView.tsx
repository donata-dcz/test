import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { SectionHeader } from '@/components/layout/SectionHeader'
import { Button } from '@/components/ui/Button'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { useApiQuery } from '@/hooks/useApiQuery'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import { servicesApi } from '@/api/services'
import { useCatalog } from '../hooks/useCatalog'
import { localAccounts } from '../localAccounts'
import { useConnectService } from '../hooks/useConnectService'
import type { CatalogService, Connection } from '../types'
import { AccessDialog } from './AccessDialog'
import { ActionsDialog } from './ActionsDialog'
import { ConnectDialog } from './ConnectDialog'
import { DisconnectDialog } from './DisconnectDialog'
import { ServiceCard } from './ServiceCard'
import { ServiceRow } from './ServiceRow'
import styles from './Services.module.css'

type Opened = { kind: 'access' | 'disconnect' | 'actions' | 'connect'; service: string } | null

export function ServicesView() {
  const { t } = useTranslation()
  const location = useLocation()
  const isTablet = useMediaQuery(MEDIA.tablet)
  const catalog = useCatalog()
  const connections = useApiQuery((signal) => servicesApi.connections(signal), [])
  const { connect, pending, failed } = useConnectService()
  const [opened, setOpened] = useState<Opened>(null)
  const [message, setMessage] = useState<string | null>(null)
  const justConnected = (location.state as { connected?: string } | null)?.connected

  const loading = catalog.state.status === 'loading' || connections.state.status === 'loading'
  const error =
    catalog.state.status === 'error'
      ? catalog.state.error
      : connections.state.status === 'error' && connections.state.error
  const header = (description?: string) => <PageHeader title={t('services.title')} description={description} />

  if (loading)
    return (
      <>
        {header()}
        <Skeleton rows={6} variant="grid" />
      </>
    )
  if (error || catalog.state.status !== 'success' || connections.state.status !== 'success')
    return (
      <>
        {header()}
        <LoadError
          error={error}
          onRetry={() => {
            catalog.reload()
            connections.reload()
          }}
        />
      </>
    )

  const services = catalog.state.data
  if (catalog.state.data.length === 0)
    return (
      <>
        {header()}
        <Notice tone="neutral">{t('services.emptyCatalog')}</Notice>
        <Button variant="secondary" onClick={catalog.reload}>
          {t('common.retry')}
        </Button>
      </>
    )
  const linked = connections.state.data
  const connectionOf = (name: string) => linked.find((item) => item.service === name)
  const find = (name: string | undefined) => services.find((service) => service.name === name)
  const connectedServices = services
    .filter((service) => connectionOf(service.name))
    .sort(
      (a, b) => Number(connectionOf(b.name)?.status === 'expired') - Number(connectionOf(a.name)?.status === 'expired'),
    )
  const otherServices = services.filter((service) => !connectionOf(service.name))
  const active = linked.filter((item) => item.status === 'connected').length
  const expired = linked.length - active
  const failedService = find(failed ?? undefined)

  const handlers = (service: CatalogService) => ({
    connecting: pending === service.name,
    onConnect: () =>
      service.planned ? setOpened({ kind: 'connect', service: service.name }) : void connect(service.name),
    onToggle: (enabled: boolean) => {
      void servicesApi.setEnabled(service.name, enabled)
      connections.setData((list) => list.map((item) => (item.service === service.name ? { ...item, enabled } : item)))
      setMessage(t(enabled ? 'services.enabledDone' : 'services.pausedDone', { service: service.title }))
    },
    onShowAccess: () => setOpened({ kind: 'access', service: service.name }),
    onManage: () => setOpened({ kind: 'access', service: service.name }),
    onDisconnect: () => setOpened({ kind: 'disconnect', service: service.name }),
    onShowActions: () => setOpened({ kind: 'actions', service: service.name }),
  })

  const renderList = (list: CatalogService[], compact = false) =>
    isTablet ? (
      <ul className={compact ? styles.compactGrid : styles.grid}>
        {list.map((service) => (
          <li key={service.name}>
            <ServiceCard
              service={service}
              connection={connectionOf(service.name)}
              compact={compact}
              {...handlers(service)}
            />
          </li>
        ))}
      </ul>
    ) : (
      <ul className={styles.rows}>
        {list.map((service) => (
          <ServiceRow
            key={service.name}
            service={service}
            connection={connectionOf(service.name)}
            {...handlers(service)}
          />
        ))}
      </ul>
    )

  const openedService = find(opened?.service)
  const openedConnection: Connection | undefined = opened ? connectionOf(opened.service) : undefined

  return (
    <>
      {header(
        linked.length === 0
          ? t('services.introShort')
          : isTablet
            ? t('services.intro')
            : t(expired ? 'services.summary' : 'services.summaryAllActive', { active, expired }),
      )}
      <div aria-live="polite" className={styles.messages}>
        {message ? (
          <Notice tone="success">{message}</Notice>
        ) : (
          justConnected && (
            <Notice tone="success">
              {t('services.connectedDone', { service: find(justConnected)?.title ?? justConnected })}
            </Notice>
          )
        )}
        {failedService && <Notice tone="danger">{t('services.connectError', { service: failedService.title })}</Notice>}
      </div>
      {linked.length === 0 ? (
        <>
          <Notice tone="warning">{t('services.noAccount')}</Notice>
          {renderList(services, true)}
        </>
      ) : (
        <>
          <section className={styles.section} aria-labelledby="services-connected">
            <SectionHeader
              id="services-connected"
              title={t('services.connected')}
              info={
                isTablet && t(expired ? 'services.summaryShort' : 'services.summaryShortAllActive', { active, expired })
              }
            />
            {renderList(connectedServices)}
          </section>
          {otherServices.length > 0 && (
            <section className={styles.section} aria-labelledby="services-others">
              <SectionHeader id="services-others" title={t('services.others')} />
              {renderList(otherServices)}
            </section>
          )}
        </>
      )}

      <AccessDialog
        service={opened?.kind === 'access' ? openedService : undefined}
        connection={opened?.kind === 'access' ? openedConnection : undefined}
        onClose={() => setOpened(null)}
        onDisconnect={isTablet ? undefined : () => setOpened(opened && { kind: 'disconnect', service: opened.service })}
      />
      <DisconnectDialog
        service={opened?.kind === 'disconnect' ? openedService : undefined}
        connection={opened?.kind === 'disconnect' ? openedConnection : undefined}
        onClose={() => setOpened(null)}
        onDisconnected={(service) => {
          setOpened(null)
          connections.setData((list) => list.filter((item) => item.service !== service.name))
          setMessage(t('services.disconnectDialog.done', { service: service.title }))
        }}
      />
      <ConnectDialog
        service={opened?.kind === 'connect' ? openedService : undefined}
        onClose={() => setOpened(null)}
        onAuthorize={(service) => {
          localAccounts.connect(service, t('services.demoAccount'), (name) => t(`services.plannedItems.${name}`))
          setOpened(null)
          connections.reload()
          setMessage(t('services.connectedDone', { service: service.title }))
        }}
      />
      <ActionsDialog service={opened?.kind === 'actions' ? openedService : undefined} onClose={() => setOpened(null)} />
    </>
  )
}
