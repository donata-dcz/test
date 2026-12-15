import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '@/utils/cx'
import styles from './PageHeader.module.css'

interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
  before?: ReactNode
  className?: string
}

export function PageHeader({ title, description, aside, before, className }: PageHeaderProps) {
  return (
    <div className={cx(styles.header, className)}>
      <div className={styles.text}>
        {before}
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {aside && <div className={styles.aside}>{aside}</div>}
    </div>
  )
}

export function KeyFigure({
  value,
  label,
  tone,
  to,
}: {
  to: string
  value: ReactNode
  label: string
  tone?: 'danger'
}) {
  return (
    <Link to={to} className={cx(styles.figure, tone === 'danger' && styles.dangerFigure)}>
      <span className={cx(styles.figureValue, tone === 'danger' && styles.danger)}>{value}</span>
      <span className={styles.figureLabel}>{label}</span>
    </Link>
  )
}
