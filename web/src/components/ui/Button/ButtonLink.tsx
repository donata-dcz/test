import { Link, type LinkProps } from 'react-router'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './Button.module.css'

interface ButtonLinkProps extends LinkProps {
  variant?: 'primary' | 'secondary' | 'ghost'
  icon?: IconName
  iconOnly?: boolean
  fullWidth?: boolean
}

export function ButtonLink({
  variant = 'primary',
  icon,
  iconOnly = false,
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      className={cx(
        styles.button,
        styles[variant],
        iconOnly && styles.iconOnly,
        fullWidth && styles.fullWidth,
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={18} />}
      {!iconOnly && children}
    </Link>
  )
}
