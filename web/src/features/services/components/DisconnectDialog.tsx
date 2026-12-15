import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { Notice } from '@/components/ui/Notice'
import { servicesApi } from '@/api/services'
import { serviceIcon } from '../serviceIcons'
import type { CatalogService, Connection } from '../types'
import styles from './Services.module.css'

interface DisconnectDialogProps {
  service: CatalogService | undefined
  connection: Connection | undefined
  onClose: () => void
  onDisconnected: (service: CatalogService) => void
}

export function DisconnectDialog({ service, connection, onClose, onDisconnected }: DisconnectDialogProps) {
  const { t } = useTranslation()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const title = service?.title ?? ''

  async function confirm() {
    if (!service) return
    setPending(true)
    setFailed(false)
    try {
      await servicesApi.disconnect(service.name)
      onDisconnected(service)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={Boolean(service && connection)}
      onClose={onClose}
      icon={service && serviceIcon(service.name)}
      title={t('services.disconnectDialog.title', { service: title })}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button danger loading={pending} onClick={() => void confirm()}>
            {t('services.disconnectOf', { service: title })}
          </Button>
        </>
      }
    >
      {connection && (
        <div className={styles.access}>
          <p>
            {t('services.disconnectDialog.text', { service: title, account: connection.account })}{' '}
            {connection.workflows.length > 0
              ? t('services.disconnectDialog.paused')
              : t('services.disconnectDialog.noWorkflow')}
          </p>
          {connection.workflows.length > 0 && (
            <ul className={styles.pausedList}>
              {connection.workflows.map((workflow) => (
                <li key={workflow.id} className={styles.pausedItem}>
                  <Icon name="git-branch" size={16} />
                  <span className={styles.accessText}>{workflow.name}</span>
                  <span className={styles.willPause}>{t('services.disconnectDialog.willPause')}</span>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.small}>{t('services.disconnectDialog.after', { service: title })}</p>
          {failed && (
            <Notice tone="danger" live="assertive">
              {t('services.disconnectDialog.error')}
            </Notice>
          )}
        </div>
      )}
    </Dialog>
  )
}
