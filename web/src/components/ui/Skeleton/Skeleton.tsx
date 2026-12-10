import { useTranslation } from 'react-i18next'
import { cx } from '@/utils/cx'
import styles from './Skeleton.module.css'

interface SkeletonProps {
  rows?: number
  variant?: 'card' | 'grid'
  className?: string
}

export function Skeleton({ rows = 3, variant = 'card', className }: SkeletonProps) {
  const { t } = useTranslation()
  return (
    <div className={cx(styles.skeleton, styles[variant], className)}>
      <output className="visuallyHidden">{t('common.loading')}</output>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} className={styles.block} aria-hidden="true" />
      ))}
    </div>
  )
}
