import type { ButtonHTMLAttributes } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './Button.module.css'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  danger?: boolean
  icon?: IconName
  iconOnly?: boolean
  fullWidth?: boolean
  loading?: boolean
}

export function Button({
  variant = 'primary',
  danger = false,
  icon,
  iconOnly = false,
  fullWidth = false,
  loading = false,
  type = 'button',
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        styles[variant],
        danger && styles.danger,
        iconOnly && styles.iconOnly,
        fullWidth && styles.fullWidth,
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {icon && <Icon name={icon} size={18} />}
      {!iconOnly && children}
    </button>
  )
}
