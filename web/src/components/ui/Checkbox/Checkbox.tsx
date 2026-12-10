import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon } from '../Icon'
import styles from './Checkbox.module.css'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  label: ReactNode
  id?: string
  error?: string
}

export function Checkbox({ label, id, error, className, ...inputProps }: CheckboxProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  return (
    <div className={cx(styles.wrapper, className)}>
      <div className={styles.checkbox}>
        <input
          {...inputProps}
          id={inputId}
          type="checkbox"
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <span className={cx(styles.box, error && styles.invalid)} aria-hidden="true">
          <Icon name="check" size={14} className={styles.check} />
        </span>
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      </div>
      <div className={styles.live} aria-live="polite">
        {error && (
          <p id={errorId} className={styles.error}>
            <Icon name="alert-triangle" size={16} />
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
