import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { serviceIcon } from '@/features/services'
import type { CatalogItem, CatalogService } from '@/features/services/types'
import styles from './Builder.module.css'

interface StepPickerProps {
  open: boolean
  mode: 'trigger' | 'reaction'
  services: CatalogService[]
  catalog: CatalogService[]
  canAddCondition: boolean
  onClose: () => void
  onPick: (service: CatalogService, item: CatalogItem) => void
  onAddCondition: () => void
}

export function StepPicker({
  open,
  mode,
  services,
  catalog,
  canAddCondition,
  onClose,
  onPick,
  onAddCondition,
}: StepPickerProps) {
  const { t } = useTranslation()
  const [serviceName, setServiceName] = useState<string | null>(null)
  const kind = mode === 'trigger' ? 'actions' : 'reactions'
  const available = services.filter((service) => service[kind].length > 0)
  const unavailable = services.filter((service) => service[kind].length === 0)
  const service = available.find((entry) => entry.name === serviceName)

  const close = () => {
    setServiceName(null)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={service ? service.title : t(mode === 'trigger' ? 'builder.picker.ifWhich' : 'builder.picker.thenWhich')}
      actions={
        <Button variant="secondary" onClick={close}>
          {t('common.cancel')}
        </Button>
      }
    >
      <div className={styles.picker}>
        {service ? (
          <>
            <Button variant="ghost" icon="arrow-left" onClick={() => setServiceName(null)}>
              {t('common.back')}
            </Button>
            <ul className={styles.pickerList}>
              {service[kind].map((item) => (
                <li key={item.name}>
                  <button
                    type="button"
                    className={styles.pickerItem}
                    onClick={() => {
                      setServiceName(null)
                      onPick(service, item)
                    }}
                  >
                    <Icon name={serviceIcon(service.name)} size={20} />
                    {item.description}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <ul className={styles.bubbles}>
              {available.map((entry) => (
                <li key={entry.name}>
                  <button type="button" className={styles.bubble} onClick={() => setServiceName(entry.name)}>
                    <span className={styles.tile} aria-hidden="true">
                      <Icon name={serviceIcon(entry.name)} size={24} />
                    </span>
                    <b>{entry.title}</b>
                  </button>
                </li>
              ))}
              {unavailable.map((entry) => (
                <li key={entry.name}>
                  <button type="button" className={styles.bubble} disabled>
                    <span className={styles.tile} aria-hidden="true">
                      <Icon name={serviceIcon(entry.name)} size={24} />
                    </span>
                    <b>{entry.title}</b>
                    <span className={styles.bubbleNote}>
                      {t(mode === 'trigger' ? 'builder.picker.noEvent' : 'builder.picker.noReaction')}
                    </span>
                  </button>
                </li>
              ))}
              {mode === 'reaction' && canAddCondition && (
                <li>
                  <button
                    type="button"
                    className={styles.bubble}
                    onClick={() => {
                      close()
                      onAddCondition()
                    }}
                  >
                    <span className={styles.tile} aria-hidden="true">
                      <Icon name="arrows-split-2" size={24} />
                    </span>
                    <b>{t('builder.catalog.conditionService')}</b>
                  </button>
                </li>
              )}
            </ul>
            {services.length < catalog.length && (
              <Link to="/services" className={styles.connectMore}>
                {t('builder.catalog.connectMore')}
              </Link>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}
