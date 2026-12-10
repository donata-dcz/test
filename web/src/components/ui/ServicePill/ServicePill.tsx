import { cx } from '@/utils/cx'
import styles from './ServicePill.module.css'

export function ServicePill({ label, className }: { label: string; className?: string }) {
  return <span className={cx(styles.pill, className)}>{label}</span>
}
