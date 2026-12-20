import { useState } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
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
  const [paused, setPaused] = useState<Set<string>>(() => new Set(localAccounts.pausedServices()))

  const loading = catalog.state.status === 'loading' || connections.state.status === 'loading'
  const error =
    catalog.state.status === 'error'
      ? catalog.state.error
      : connections.state.status === 'error' && connections.state.error
  const header = () => <PageHeader title={t('services.title')} />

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
  const failedService = find(failed ?? undefined)
  const isEnabled = (name: string) => !paused.has(name)

  const handlers = (service: CatalogService) => ({
    connecting: pending === service.name,
    enabled: isEnabled(service.name),
    onConnect: () =>
      service.planned ? setOpened({ kind: 'connect', service: service.name }) : void connect(service.name),
    onToggle: (enabled: boolean) => {
      void servicesApi.setEnabled(service.name, enabled)
      setPaused((current) => {
        const next = new Set(current)
        if (enabled) next.delete(service.name)
        else next.add(service.name)
        return next
      })
    },
    onShowAccess: () => setOpened({ kind: 'access', service: service.name }),
    onManage: () => setOpened({ kind: 'access', service: service.name }),
    onDisconnect: () => setOpened({ kind: 'disconnect', service: service.name }),
    onShowActions: () => setOpened({ kind: 'actions', service: service.name }),
  })

  const openedService = find(opened?.service)
  const openedConnection: Connection | undefined = opened ? connectionOf(opened.service) : undefined

  return (
    <>
      {header()}
      <div aria-live="polite" className={styles.messages}>
        {(message || justConnected) && (
          <Notice tone="success">
            {message ?? t('services.connectedDone', { service: find(justConnected)?.title ?? justConnected })}
          </Notice>
        )}
        {failedService && <Notice tone="danger">{t('services.connectError', { service: failedService.title })}</Notice>}
      </div>
      {isTablet ? (
        <ul className={styles.grid}>
          {services.map((service) => (
            <li key={service.name}>
              <ServiceCard service={service} connection={connectionOf(service.name)} {...handlers(service)} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={styles.rows}>
          {services.map((service) => (
            <ServiceRow
              key={service.name}
              service={service}
              connection={connectionOf(service.name)}
              {...handlers(service)}
            />
          ))}
        </ul>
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
          setPaused((current) => {
            const next = new Set(current)
            next.delete(service.name)
            return next
          })
        }}
      />
      <ConnectDialog
        service={opened?.kind === 'connect' ? openedService : undefined}
        onClose={() => setOpened(null)}
        onAuthorize={(service) => {
          localAccounts.connect(service, t('services.demoAccount'), (name) => t(`services.plannedItems.${name}`))
          setOpened(null)
          connections.reload()
        }}
      />
      <ActionsDialog service={opened?.kind === 'actions' ? openedService : undefined} onClose={() => setOpened(null)} />
    </>
  )
}
