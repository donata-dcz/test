import { cx } from '@/utils/cx'
import styles from './Logo.module.css'

interface LogoProps {
  tone?: 'default' | 'panel'
  markOnly?: boolean
  className?: string
}

export function Logo({ tone = 'default', markOnly = false, className }: LogoProps) {
  return (
    <span className={cx(styles.logo, tone === 'panel' && styles.panel, className)}>
      <svg className={styles.mark} width="40" height="20" viewBox="0 0 40 20" fill="none" aria-hidden="true">
        <circle cx="8" cy="10" r="6" stroke="currentColor" strokeWidth="1.6" />
        <path d="M14 10H26" stroke="currentColor" strokeWidth="1.6" />
        <circle className={styles.dot} cx="32" cy="10" r="6" />
      </svg>
      {!markOnly && <span className={styles.name}>Area</span>}
    </span>
  )
}
