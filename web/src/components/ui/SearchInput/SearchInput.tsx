import type { InputHTMLAttributes } from 'react'
import { cx } from '@/utils/cx'
import { Icon } from '../Icon'
import styles from './SearchInput.module.css'

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  collapsible?: boolean
}

export function SearchInput({ label, className, collapsible = false, value, ...inputProps }: SearchInputProps) {
  const filled = typeof value === 'string' ? value.length > 0 : false
  return (
    <div className={cx(styles.search, collapsible && styles.collapsible, filled && styles.filled, className)}>
      <Icon name="search" size={16} className={styles.icon} />
      <input {...inputProps} value={value} type="search" aria-label={label} className={styles.input} />
    </div>
  )
}
