import { cx } from '@/utils/cx'
import styles from './StatusBadge.module.css'

export interface StatusBadgeProps {
  tone: 'success' | 'danger' | 'warning' | 'neutral'
  label: string
  className?: string
}

export function StatusBadge({ tone, label, className }: StatusBadgeProps) {
  return (
    <span className={cx(styles.badge, styles[tone], className)}>
      <span className={styles.dot} aria-hidden="true" />
      {label}
    </span>
  )
}
