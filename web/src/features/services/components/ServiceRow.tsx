import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
import type { CatalogService, Connection } from '../types'
import { ConnectButton } from './ConnectButton'
import { ServiceIcon } from './ServiceIcon'
import styles from './Services.module.css'

interface ServiceRowProps {
  service: CatalogService
  connection?: Connection
  enabled: boolean
  connecting: boolean
  onConnect: () => void
  onManage: () => void
  onShowActions: () => void
  onToggle: (enabled: boolean) => void
}

export function ServiceRow({
  service,
  connection,
  enabled,
  connecting,
  onConnect,
  onManage,
  onShowActions,
  onToggle,
}: ServiceRowProps) {
  const { t } = useTranslation()
  const expired = connection?.status === 'expired'
  let status = t(service.auth === 'none' ? 'services.status.noAccount' : 'services.status.notConnected')
  let action
  if (connection?.status === 'connected') {
    status = t('services.status.connected', { account: connection.account })
    action = (
      <Button variant="secondary" onClick={onManage} aria-label={t('services.manageOf', { service: service.title })}>
        {t('services.manage')}
      </Button>
    )
  } else if (expired) {
    status = t('services.status.expired')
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
    action = <ConnectButton service={service} pending={connecting} onConnect={onConnect} short />
  }
  return (
    <li className={styles.row}>
      <ServiceIcon service={service.name} />
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{service.title}</span>
        <span className={styles.rowStatus}>{status}</span>
      </span>
      {!expired && (
        <Switch checked={enabled} onChange={onToggle} label={t('services.enableOf', { service: service.title })} />
      )}
      {action}
    </li>
  )
}
