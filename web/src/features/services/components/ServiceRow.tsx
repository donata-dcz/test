import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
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
  onDisconnect: () => void
  onToggle: (enabled: boolean) => void
}

export function ServiceRow({
  service,
  connection,
  enabled,
  connecting,
  onConnect,
  onDisconnect,
  onToggle,
}: ServiceRowProps) {
  const { t } = useTranslation()
  const expired = connection?.status === 'expired'
  const usable = service.auth === 'none' || connection?.status === 'connected'
  let status = t(service.auth === 'none' ? 'services.status.noAccount' : 'services.status.notConnected')
  let action
  if (connection?.status === 'connected') {
    status = t('services.status.connected', { account: connection.account })
    action = (
      <Button
        variant="secondary"
        onClick={onDisconnect}
        aria-label={t('services.disconnectOf', { service: service.title })}
      >
        {t('services.disconnect')}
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
    action = null
  } else {
    action = <ConnectButton service={service} pending={connecting} onConnect={onConnect} short />
  }
  return (
    <li className={styles.row}>
      <ServiceIcon service={service.name} />
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{service.title}</span>
        <span className={styles.rowStatus}>
          {usable ? `${t(enabled ? 'services.status.on' : 'services.status.off')}, ${status}` : status}
        </span>
      </span>
      {usable && (
        <Button
          variant="secondary"
          onClick={() => onToggle(!enabled)}
          aria-label={t(enabled ? 'services.deactivateOf' : 'services.activateOf', { service: service.title })}
        >
          {t(enabled ? 'services.deactivate' : 'services.activate')}
        </Button>
      )}
      {action}
    </li>
  )
}
