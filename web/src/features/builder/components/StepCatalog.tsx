import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Icon } from '@/components/ui/Icon'
import { SearchInput } from '@/components/ui/SearchInput'
import { serviceIcon } from '@/features/services'
import type { CatalogItem, CatalogService } from '@/features/services/types'
import type { Target } from '../builderState'
import styles from './Builder.module.css'

interface StepCatalogProps {
  services: CatalogService[]
  catalog: CatalogService[]
  mode: 'trigger' | 'reaction'
  canAddCondition: boolean
  target: Target
  hasCondition: boolean
  onPick: (service: CatalogService, item: CatalogItem) => void
  onAddCondition: () => void
}

export function StepCatalog({
  services,
  catalog,
  mode,
  canAddCondition,
  target,
  hasCondition,
  onPick,
  onAddCondition,
}: StepCatalogProps) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const kind = mode === 'trigger' ? 'actions' : 'reactions'
  const search = query.trim().toLowerCase()
  const entries = services
    .flatMap((service) => service[kind].map((item) => ({ service, item })))
    .filter(
      ({ service, item }) =>
        !search || item.description.toLowerCase().includes(search) || service.title.toLowerCase().includes(search),
    )
  const showCondition =
    mode === 'reaction' && canAddCondition && (!search || t('builder.catalog.condition').toLowerCase().includes(search))
  const itemCount = catalog.reduce((total, service) => total + service.actions.length + service.reactions.length, 0)

  return (
    <aside className={styles.catalog} aria-labelledby="catalog-title">
      <h2 id="catalog-title" className={styles.columnTitle}>
        {mode === 'trigger' ? t('builder.catalog.chooseTrigger') : t('builder.catalog.addStep')}
      </h2>
      {mode === 'trigger' && <p className={styles.columnText}>{t('builder.catalog.chooseTriggerText')}</p>}
      <SearchInput
        label={mode === 'trigger' ? t('builder.catalog.filterTriggers') : t('builder.catalog.filterActions')}
        placeholder={mode === 'trigger' ? t('builder.catalog.filterTriggers') : t('builder.catalog.filterActions')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {mode === 'reaction' && hasCondition && (
        <p className={styles.columnText} aria-live="polite">
          {t(`builder.catalog.addTo.${target}`)}
        </p>
      )}
      <div className={styles.catalogGroups}>
        {entries.length > 0 && (
          <section aria-labelledby="catalog-items">
            <h3 id="catalog-items" className={mode === 'trigger' ? 'visuallyHidden' : styles.groupTitle}>
              {mode === 'trigger' ? t('builder.catalog.chooseTrigger') : t('builder.catalog.reactions')}
            </h3>
            <ul className={styles.catalogList}>
              {entries.map(({ service, item }) => (
                <li key={`${service.name}.${item.name}`}>
                  <button type="button" className={styles.catalogItem} onClick={() => onPick(service, item)}>
                    <Icon name={serviceIcon(service.name)} size={20} />
                    <span className={styles.catalogText}>
                      <span className={styles.catalogName}>{item.description}</span>
                      <span className={styles.catalogService}>{service.title}</span>
                    </span>
                    {mode === 'trigger' && <Icon name="chevron-right" size={18} className={styles.catalogChevron} />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {showCondition && (
          <section aria-labelledby="catalog-logic">
            <h3 id="catalog-logic" className={styles.groupTitle}>
              {t('builder.catalog.logic')}
            </h3>
            <ul className={styles.catalogList}>
              <li>
                <button type="button" className={styles.catalogItem} onClick={onAddCondition}>
                  <Icon name="arrows-split-2" size={20} />
                  <span className={styles.catalogText}>
                    <span className={styles.catalogName}>{t('builder.catalog.condition')}</span>
                    <span className={styles.catalogService}>{t('builder.catalog.conditionService')}</span>
                  </span>
                </button>
              </li>
            </ul>
          </section>
        )}
        {entries.length === 0 && !showCondition && (
          <p className={styles.columnText}>
            {search ? t('builder.catalog.noResult', { query: query.trim() }) : t('builder.catalog.empty')}
          </p>
        )}
        {services.length < catalog.length && (
          <Link to="/services" className={styles.connectMore}>
            {t('builder.catalog.connectMore')}
          </Link>
        )}
      </div>
      <p className={styles.catalogFooter}>
        {t('builder.catalog.loaded', { services: catalog.length, items: itemCount })}
      </p>
    </aside>
  )
}
