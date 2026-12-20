import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { serviceIcon } from '../serviceIcons'
import type { CatalogService } from '../types'
import styles from './Services.module.css'

interface ConnectDialogProps {
  service: CatalogService | undefined
  onClose: () => void
  onAuthorize: (service: CatalogService) => void
}

/** Consent screen for services the server cannot connect yet: the account stays in this browser. */
export function ConnectDialog({ service, onClose, onAuthorize }: ConnectDialogProps) {
  const { t } = useTranslation()
  const title = service?.title ?? ''
  return (
    <Dialog
      open={Boolean(service)}
      onClose={onClose}
      icon={service && serviceIcon(service.name)}
      title={t('services.connectDialog.title', { service: title })}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => service && onAuthorize(service)}>
            {t('services.connectDialog.authorize', { service: title })}
          </Button>
        </>
      }
    >
      {service && (
        <div className={styles.access}>
          <section className={styles.accessGroup} aria-labelledby="connect-can">
            <h3 id="connect-can" className={styles.accessHeading}>
              {t('services.connectDialog.can', { service: title })}
            </h3>
            <ul className={styles.accessList}>
              {[...service.actions, ...service.reactions].map((item) => (
                <li key={item.name} className={styles.accessItem}>
                  <Icon name="circle-check" size={18} className={styles.allowed} />
                  <span className={styles.accessText}>{item.description}</span>
                </li>
              ))}
            </ul>
          </section>
          <Notice tone="neutral">{t('services.connectDialog.local')}</Notice>
        </div>
      )}
    </Dialog>
  )
}
