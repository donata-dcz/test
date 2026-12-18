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
  /** `trigger` offers the Actions of the services, `reaction` their REActions. */
  mode: 'trigger' | 'reaction'
  /** Services the user can use now (no account needed, or connected). */
  services: CatalogService[]
  /** Every service of the catalogue, to tell when some are missing from the grid. */
  total: number
  onPick: (service: CatalogService, item: CatalogItem) => void
  onClose: () => void
}

/**
 * Two small steps, one choice each: the service (a grid of icons), then what it
 * does (a short list). Nothing else is on screen, so the next step is obvious.
 */
export function StepPicker({ mode, services, total, onPick, onClose }: StepPickerProps) {
  const { t } = useTranslation()
  const [serviceName, setServiceName] = useState<string | null>(null)
  const kind = mode === 'trigger' ? 'actions' : 'reactions'
  const offered = services.filter((service) => service[kind].length > 0)
  const service = offered.find((entry) => entry.name === serviceName)

  return (
    <Dialog
      open
      onClose={onClose}
      title={
        service
          ? t(mode === 'trigger' ? 'builder.picker.eventTitle' : 'builder.picker.taskTitle', { service: service.title })
          : t(mode === 'trigger' ? 'builder.picker.triggerTitle' : 'builder.picker.reactionTitle')
      }
      actions={
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      }
    >
      {service ? (
        <div className={styles.pickerStep}>
          <button type="button" className={styles.pickerBack} onClick={() => setServiceName(null)}>
            {t('builder.picker.back')}
          </button>
          <ul className={styles.pickerList}>
            {service[kind].map((item) => (
              <li key={item.name}>
                <button type="button" className={styles.pickerItem} onClick={() => onPick(service, item)}>
                  <span className={styles.pickerItemName}>{item.description}</span>
                  <Icon name="chevron-right" size={18} className={styles.catalogChevron} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className={styles.pickerStep}>
          {offered.length > 0 ? (
            <ul className={styles.pickerGrid}>
              {offered.map((entry) => (
                <li key={entry.name}>
                  <button type="button" className={styles.pickerService} onClick={() => setServiceName(entry.name)}>
                    <span className={styles.pickerTile} aria-hidden="true">
                      <Icon name={serviceIcon(entry.name)} size={24} />
                    </span>
                    <span className={styles.pickerServiceName}>{entry.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.columnText}>{t('builder.picker.none')}</p>
          )}
          {offered.length < total && (
            <Link to="/services" className={styles.connectMore}>
              {t('builder.catalog.connectMore')}
            </Link>
          )}
        </div>
      )}
    </Dialog>
  )
}
