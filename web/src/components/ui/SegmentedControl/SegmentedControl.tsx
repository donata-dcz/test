import { useId } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './SegmentedControl.module.css'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: IconName
  iconOnly?: boolean
  lang?: string
}

interface SegmentedControlProps<T extends string> {
  label: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  size?: 'default' | 'compact'
  bare?: boolean
  className?: string
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'default',
  bare = false,
  className,
}: SegmentedControlProps<T>) {
  const name = useId()
  const index = options.findIndex((option) => option.value === value)
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(styles.group, size === 'compact' && styles.compact, bare && styles.bare, className)}
      data-count={options.length}
      data-index={Math.max(index, 0)}
    >
      {index >= 0 && <span className={styles.thumb} aria-hidden="true" />}
      {options.map((option) => (
        <label
          key={option.value}
          className={cx(styles.option, option.value === value && styles.selected)}
          lang={option.lang}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className={styles.input}
          />
          {option.icon && <Icon name={option.icon} size={size === 'compact' ? 16 : 18} />}
          <span className={option.iconOnly ? 'visuallyHidden' : undefined}>{option.label}</span>
        </label>
      ))}
    </div>
  )
}
