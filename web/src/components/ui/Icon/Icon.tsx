import type { CSSProperties } from 'react'
import { cx } from '@/utils/cx'
import { iconUrl } from './iconUrl'
import type { IconName } from './iconNames'
import styles from './Icon.module.css'

interface IconProps {
  name: IconName
  size?: number
  label?: string
  className?: string
}

export function Icon({ name, size = 24, label, className }: IconProps) {
  const style = { '--icon': `url("${iconUrl(name)}")`, '--icon-size': `${size / 16}rem` } as CSSProperties
  return (
    <span
      className={cx(styles.icon, className)}
      style={style}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    />
  )
}
