import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './SectionHeader.module.css'

interface SectionHeaderProps {
  title: ReactNode
  info?: ReactNode
  id?: string
  level?: 2 | 3
  className?: string
}

export function SectionHeader({ title, info, id, level = 2, className }: SectionHeaderProps) {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <div className={cx(styles.header, className)}>
      <Heading id={id} className={styles.title}>
        {title}
      </Heading>
      {info && <div className={styles.info}>{info}</div>}
    </div>
  )
}
