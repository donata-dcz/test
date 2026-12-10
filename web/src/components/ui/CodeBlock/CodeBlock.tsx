import { cx } from '@/utils/cx'
import styles from './CodeBlock.module.css'

export interface CodeEntry {
  key: string
  value: string
}

interface CodeBlockProps {
  entries: CodeEntry[]
  label: string
  className?: string
}

export function CodeBlock({ entries, label, className }: CodeBlockProps) {
  return (
    <section className={cx(styles.block, className)} aria-label={label} tabIndex={0}>
      <dl className={styles.list}>
        {entries.map((entry) => (
          <div key={entry.key} className={styles.row}>
            <dt className={styles.key}>{entry.key}</dt>
            <dd className={styles.value}>{entry.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
