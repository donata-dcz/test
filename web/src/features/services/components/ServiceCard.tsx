import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatDate } from '@/utils/format'
import type { CatalogService, Connection } from '../types'
import { ConnectButton } from './ConnectButton'
import { ServiceIcon } from './ServiceIcon'
import styles from './Services.module.css'

interface ServiceCardProps {
  service: CatalogService
  connection?: Connection
  compact?: boolean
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
  compact,
  connecting,
  onConnect,
  onShowAccess,
  onDisconnect,
  onShowActions,
  onToggle,
}: ServiceCardProps) {
  const { t, i18n } = useTranslation()
  const titleId = `service-${service.name}`

  let badge = null
  let body = null
  let actions = null
  let toggle = null
  const paused = connection?.enabled === false
  if (connection?.status === 'connected') {
    badge = paused ? (
      <StatusBadge tone="neutral" label={t('services.status.paused')} />
    ) : (
      <StatusBadge tone="success" label={t('services.status.connected')} />
    )
    body = (
      <>
        <p>{t('services.account', { account: connection.account })}</p>
        <p>
          {connection.workflows.length
            ? t('services.usedBy', { count: connection.workflows.length })
            : t('services.usedByNone')}
        </p>
      </>
    )
    toggle = <Switch checked={!paused} onChange={onToggle} label={t('services.enableOf', { service: service.title })} />
    actions = (
      <>
        <Button
          variant="secondary"
          onClick={onShowAccess}
          aria-label={t('services.seeAccessOf', { service: service.title })}
        >
          {t('services.seeAccess')}
        </Button>
        <Button
          variant="secondary"
          danger
          icon="logout"
          onClick={onDisconnect}
          aria-label={t('services.disconnectOf', { service: service.title })}
        >
          {t('services.disconnect')}
        </Button>
      </>
    )
  } else if (connection?.status === 'expired') {
    badge = <StatusBadge tone="warning" label={t('services.status.expired')} />
    body = (
      <p>
        {t('services.expiredText', {
          count: connection.workflows.length,
          date: formatDate(connection.expired_at ?? connection.connected_at, i18n.language),
        })}
      </p>
    )
    actions = (
      <>
        <Button
          loading={connecting}
          onClick={onConnect}
          aria-label={t('services.reconnectOf', { service: service.title })}
        >
          {t('services.reconnect')}
        </Button>
        <Button
          variant="secondary"
          danger
          icon="logout"
          onClick={onDisconnect}
          aria-label={t('services.disconnectOf', { service: service.title })}
        >
          {t('services.disconnect')}
        </Button>
      </>
    )
  } else {
    const noAccount = service.auth === 'none'
    badge = compact ? null : (
      <StatusBadge tone="neutral" label={t(noAccount ? 'services.status.noAccount' : 'services.status.notConnected')} />
    )
    body = compact ? null : <p>{service.description}</p>
    actions = noAccount ? (
      <Button
        variant="secondary"
        icon="bolt"
        fullWidth
        onClick={onShowActions}
        aria-label={t('services.seeActionsOf', { service: service.title })}
      >
        {t('services.seeActions')}
      </Button>
    ) : (
      <ConnectButton service={service} pending={connecting} onConnect={onConnect} fullWidth={compact} />
    )
  }

  return (
    <article className={compact ? styles.compactCard : styles.card} aria-labelledby={titleId}>
      <header className={styles.cardHeader}>
        <ServiceIcon service={service.name} iconSize={compact ? 20 : 22} />
        <div className={styles.cardHeading}>
          <h3 id={titleId} className={styles.cardTitle}>
            {service.title}
          </h3>
          {compact ? (
            <p className={styles.cardDescription}>
              {service.auth === 'none' ? t('services.status.noAccount') : service.description}
            </p>
          ) : (
            badge
          )}
        </div>
        {toggle}
      </header>
      {body && <div className={styles.cardBody}>{body}</div>}
      <div className={compact ? styles.compactActions : styles.cardActions}>{actions}</div>
    </article>
  )
}
