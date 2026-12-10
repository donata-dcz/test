import { useTranslation } from 'react-i18next'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { serviceIcon } from '../serviceIcons'
import type { CatalogItem, CatalogService } from '../types'
import styles from './Services.module.css'

export function ActionsDialog({ service, onClose }: { service: CatalogService | undefined; onClose: () => void }) {
  const { t } = useTranslation()
  const group = (id: string, title: string, items: CatalogItem[]) => (
    <section className={styles.accessGroup} aria-labelledby={id}>
      <h3 id={id} className={styles.accessHeading}>
        {title}
      </h3>
      {items.length ? (
        <ul className={styles.accessList}>
          {items.map((item) => (
            <li key={item.name} className={styles.accessItem}>
              <span className={styles.accessText}>{item.description}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.small}>{t('services.actionsDialog.none')}</p>
      )}
    </section>
  )
  return (
    <Dialog
      open={Boolean(service)}
      onClose={onClose}
      icon={service && serviceIcon(service.name)}
      title={service?.title ?? ''}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          <ButtonLink to="/workflows/new" icon="plus">
            {t('services.actionsDialog.create')}
          </ButtonLink>
        </>
      }
    >
      {service && (
        <div className={styles.access}>
          <p className={styles.accessSubtitle}>{service.description}</p>
          {group('actions-triggers', t('services.actionsDialog.triggers'), service.actions)}
          {group('actions-reactions', t('services.actionsDialog.reactions'), service.reactions)}
        </div>
      )}
    </Dialog>
  )
}
