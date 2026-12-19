import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import type { CatalogService, Connection } from '../types'
import { ConnectButton } from './ConnectButton'
import { ServiceIcon } from './ServiceIcon'
import styles from './Services.module.css'

interface ServiceRowProps {
  service: CatalogService
  connection?: Connection
  connecting: boolean
  onConnect: () => void
  onManage: () => void
  onShowActions: () => void
}

export function ServiceRow({ service, connection, connecting, onConnect, onManage, onShowActions }: ServiceRowProps) {
  const { t } = useTranslation()
  let status
  let action
  if (connection?.status === 'connected') {
    status =
      connection.enabled === false ? (
        <StatusBadge tone="neutral" label={t('services.status.paused')} />
      ) : (
        <StatusBadge tone="success" label={t('services.status.connected')} />
      )
    action = (
      <Button variant="secondary" onClick={onManage} aria-label={t('services.manageOf', { service: service.title })}>
        {t('services.manage')}
      </Button>
    )
  } else if (connection?.status === 'expired') {
    status = <StatusBadge tone="warning" label={t('services.status.expired')} />
    action = (
      <Button
        loading={connecting}
        onClick={onConnect}
        aria-label={t('services.reconnectOf', { service: service.title })}
      >
        {t('services.reconnect')}
      </Button>
    )
  } else if (service.auth === 'none') {
    status = <span className={styles.rowStatus}>{t('services.status.noAccount')}</span>
    action = (
      <Button
        variant="secondary"
        onClick={onShowActions}
        aria-label={t('services.seeActionsOf', { service: service.title })}
      >
        {t('services.seeActions')}
      </Button>
    )
  } else {
    status = <span className={styles.rowStatus}>{t('services.status.notConnected')}</span>
    action = <ConnectButton service={service} pending={connecting} onConnect={onConnect} short />
  }
  return (
    <li className={styles.row}>
      <ServiceIcon service={service.name} />
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{service.title}</span>
        {status}
      </span>
      {action}
    </li>
  )
}
