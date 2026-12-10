import { cx } from '@/utils/cx'
import styles from './KeyPathChip.module.css'

export function KeyPathChip({ path, className }: { path: string; className?: string }) {
  return <code className={cx(styles.chip, className)}>{`{{ ${path} }}`}</code>
}
