import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './Notice.module.css'

const DEFAULT_ICONS: Record<NoticeProps['tone'], IconName> = {
  success: 'circle-check',
  warning: 'alert-triangle',
  danger: 'circle-x',
  neutral: 'lock',
}

export interface NoticeProps {
  tone: 'success' | 'warning' | 'danger' | 'neutral'
  children: ReactNode
  icon?: IconName
  live?: 'polite' | 'assertive'
  className?: string
}

export function Notice({ tone, children, icon, live, className }: NoticeProps) {
  const role = live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : undefined
  return (
    <div role={role} className={cx(styles.notice, styles[tone], className)}>
      <Icon name={icon ?? DEFAULT_ICONS[tone]} size={20} className={styles.icon} />
      <div className={styles.content}>{children}</div>
    </div>
  )
}
