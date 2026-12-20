import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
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
  onShowAccess: () => void
  onDisconnect: () => void
  onShowActions: () => void
  onToggle: (enabled: boolean) => void
}

export function ServiceCard({
  service,
  connection,
  enabled,
  connecting,
  onConnect,
  onShowAccess,
  onDisconnect,
  onShowActions,
  onToggle,
}: ServiceCardProps) {
  const { t } = useTranslation()
  const titleId = `service-${service.name}`
  const expired = connection?.status === 'expired'
  const connected = connection?.status === 'connected'

  let status = t(service.auth === 'none' ? 'services.status.noAccount' : 'services.status.notConnected')
  if (connected) status = t('services.status.connected', { account: connection.account })
  if (expired) status = t('services.status.expired')

  const seeActions = (
    <Button
      variant="secondary"
      icon="bolt"
      onClick={onShowActions}
      aria-label={t('services.seeActionsOf', { service: service.title })}
    >
      {t('services.seeActions')}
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
        <Button
          variant="secondary"
          onClick={onShowAccess}
          aria-label={t('services.seeAccessOf', { service: service.title })}
        >
          {t('services.seeAccess')}
        </Button>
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
  else if (service.auth === 'none') actions = seeActions
  else
    actions = (
      <>
        <ConnectButton service={service} pending={connecting} onConnect={onConnect} />
        {seeActions}
      </>
    )

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <header className={styles.cardHeader}>
        <ServiceIcon service={service.name} iconSize={22} />
        <h2 id={titleId} className={styles.cardTitle}>
          {service.title}
        </h2>
        {!expired && (
          <label className={styles.cardSwitch}>
            <span className={styles.switchText}>{t(enabled ? 'services.switchOn' : 'services.switchOff')}</span>
            <Switch checked={enabled} onChange={onToggle} label={t('services.enableOf', { service: service.title })} />
          </label>
        )}
      </header>
      <p className={styles.cardDescription}>{service.description}</p>
      <p className={expired ? styles.statusWarning : styles.status}>{status}</p>
      <div className={styles.cardActions}>{actions}</div>
    </article>
  )
}
