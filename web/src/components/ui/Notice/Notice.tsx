import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './Notice.module.css'

export interface NoticeProps {
  tone: 'success' | 'warning' | 'danger' | 'neutral'
  children: ReactNode
  icon?: string
  live?: 'polite' | 'assertive'
  className?: string
}

export function Notice({ tone, children, live, className }: NoticeProps) {
  const role = live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : undefined

  return (
    <div role={role} className={cx(styles.notice, styles[tone], className)}>
      {children}
    </div>
  )
}
