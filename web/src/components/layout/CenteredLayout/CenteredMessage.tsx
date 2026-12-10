import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import styles from './CenteredMessage.module.css'

interface CenteredMessageProps {
  icon: IconName
  tone?: 'neutral' | 'danger'
  title: string
  children?: ReactNode
  actions?: ReactNode
  centered?: boolean
  visual?: ReactNode
}

export function CenteredMessage({
  icon,
  tone = 'neutral',
  title,
  children,
  actions,
  centered,
  visual,
}: CenteredMessageProps) {
  return (
    <div className={cx(styles.message, centered && styles.centered)}>
      {visual ?? (
        <span className={cx(styles.iconCircle, styles[tone])}>
          <Icon name={icon} size={22} />
        </span>
      )}
      <h1 className={styles.title}>{title}</h1>
      {children && <div className={styles.body}>{children}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  )
}
