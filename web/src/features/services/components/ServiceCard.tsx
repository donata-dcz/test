import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import type { CatalogService, Connection } from '../types'
import { ConnectButton } from './ConnectButton'
import { ServiceIcon } from './ServiceIcon'
import styles from './Services.module.css'

interface ServiceCardProps {
  service: CatalogService
  connection?: Connection
  enabled: boolean
  connecting: boolean
  onConnect: () => void
  onDisconnect: () => void
  onToggle: (enabled: boolean) => void
}

export function ServiceCard({
  service,
  connection,
  enabled,
  connecting,
  onConnect,
  onDisconnect,
  onToggle,
}: ServiceCardProps) {
  const { t } = useTranslation()
  const titleId = `service-${service.name}`
  const expired = connection?.status === 'expired'
  const connected = connection?.status === 'connected'

  const usable = service.auth === 'none' || connected
  let status = t(service.auth === 'none' ? 'services.status.noAccount' : 'services.status.notConnected')
  if (connected) status = t('services.status.connected', { account: connection.account })
  if (expired) status = t('services.status.expired')
  if (usable) status = `${t(enabled ? 'services.status.on' : 'services.status.off')}, ${status}`

  const toggle = (
    <Button
      variant={enabled ? 'secondary' : 'primary'}
      onClick={() => onToggle(!enabled)}
      aria-label={t(enabled ? 'services.deactivateOf' : 'services.activateOf', { service: service.title })}
    >
      {t(enabled ? 'services.deactivate' : 'services.activate')}
    </Button>
  )

  const disconnect = (
    <Button
      variant="secondary"
      danger
      icon="logout"
      onClick={onDisconnect}
      aria-label={t('services.disconnectOf', { service: service.title })}
    >
      {t('services.disconnect')}
    </Button>
  )

  let actions
  if (connected)
    actions = (
      <>
        {toggle}
        {disconnect}
      </>
    )
  else if (expired)
    actions = (
      <>
        <Button
          loading={connecting}
          onClick={onConnect}
          aria-label={t('services.reconnectOf', { service: service.title })}
        >
          {t('services.reconnect')}
        </Button>
        {disconnect}
      </>
    )
  else if (service.auth === 'none') actions = toggle
  else actions = <ConnectButton service={service} pending={connecting} onConnect={onConnect} />

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <header className={styles.cardHeader}>
        <ServiceIcon service={service.name} iconSize={22} />
        <h2 id={titleId} className={styles.cardTitle}>
          {service.title}
        </h2>
      </header>
      <p className={styles.cardDescription}>{service.description}</p>
      <p className={expired ? styles.statusWarning : styles.status}>{status}</p>
      <div className={styles.cardActions}>{actions}</div>
    </article>
  )
}
