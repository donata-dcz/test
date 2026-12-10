import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { formatDate, formatRunTime } from '@/utils/format'
import { safeUrl } from '@/utils/safeUrl'
import { serviceIcon } from '../serviceIcons'
import type { CatalogService, Connection } from '../types'
import styles from './Services.module.css'

interface AccessDialogProps {
  service: CatalogService | undefined
  connection: Connection | undefined
  onClose: () => void
  onDisconnect?: () => void
}

export function AccessDialog({ service, connection, onClose, onDisconnect }: AccessDialogProps) {
  const { t, i18n } = useTranslation()
  const open = Boolean(service && connection)
  const provider = service?.provider ?? service?.title ?? ''
  const manageUrl = safeUrl(connection?.manage_url)
  return (
    <Dialog
      open={open}
      onClose={onClose}
      icon={service && serviceIcon(service.name)}
      title={t('services.access.title', { service: service?.title ?? '' })}
      actions={
        <>
          {manageUrl && (
            <a className={styles.externalLink} href={manageUrl} target="_blank" rel="noreferrer">
              {t('services.access.manageAt', { provider })}
              <Icon name="external-link" size={16} />
              <span className="visuallyHidden">{t('services.access.newTab')}</span>
            </a>
          )}
          {onDisconnect && (
            <Button variant="secondary" danger onClick={onDisconnect}>
              {t('services.disconnect')}
            </Button>
          )}
          <Button onClick={onClose}>{t('common.close')}</Button>
        </>
      }
    >
      {connection && (
        <div className={styles.access}>
          <p className={styles.accessSubtitle}>
            {t('services.access.subtitle', {
              account: connection.account,
              date: formatDate(connection.connected_at, i18n.language),
            })}
          </p>
          {connection.scopes.length > 0 && (
            <section className={styles.accessGroup} aria-labelledby="access-can">
              <h3 id="access-can" className={styles.accessHeading}>
                {t('services.access.can')}
              </h3>
              <ul className={styles.accessList}>
                {connection.scopes.map(({ scope, description }) => (
                  <li key={scope} className={styles.accessItem}>
                    <Icon name="circle-check" size={18} className={styles.allowed} />
                    <span className={styles.accessText}>{description}</span>
                    <code className={styles.scope}>{scope}</code>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {connection.denied.length > 0 && (
            <section className={styles.accessGroup} aria-labelledby="access-cannot">
              <h3 id="access-cannot" className={styles.accessHeading}>
                {t('services.access.cannot')}
              </h3>
              <ul className={styles.accessList}>
                {connection.denied.map((item) => (
                  <li key={item} className={styles.accessItem}>
                    <Icon name="circle-x" size={18} />
                    <span className={styles.accessText}>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {connection.workflows.length > 0 && (
            <section className={styles.accessGroup} aria-labelledby="access-used">
              <h3 id="access-used" className={styles.accessHeading}>
                {t('services.access.usedBy')}
              </h3>
              <ul className={styles.tags}>
                {connection.workflows.map((workflow) => (
                  <li key={workflow.id} className={styles.tag}>
                    {workflow.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Notice tone="neutral">
            {connection.token_refreshed_at
              ? t('services.access.token', {
                  time: formatRunTime(
                    connection.token_refreshed_at,
                    i18n.language,
                    { today: t('time.today'), yesterday: t('time.yesterday') },
                    { seconds: false },
                  ).toLocaleLowerCase(i18n.language),
                })
              : t('services.access.tokenNever')}
          </Notice>
        </div>
      )}
    </Dialog>
  )
}
