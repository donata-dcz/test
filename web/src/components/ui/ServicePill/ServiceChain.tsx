import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { cx } from '@/utils/cx'
import { Icon } from '../Icon'
import { ServicePill } from './ServicePill'
import styles from './ServicePill.module.css'

export function ServiceChain({ services, className }: { services: string[]; className?: string }) {
  const { t } = useTranslation()
  return (
    <span className={cx(styles.chain, className)}>
      {services.map((service, index) => (
        <Fragment key={`${service}-${index}`}>
          {index > 0 && (
            <>
              <Icon name="arrow-right" size={14} />
              <span className="visuallyHidden">{`, ${t('common.followedBy')} `}</span>
            </>
          )}
          <ServicePill label={service} />
        </Fragment>
      ))}
    </span>
  )
}
