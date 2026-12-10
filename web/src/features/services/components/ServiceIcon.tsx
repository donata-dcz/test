import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { serviceIcon } from '../serviceIcons'
import styles from './Services.module.css'

interface ServiceIconProps {
  service: string
  iconSize?: number
  large?: boolean
}

export function ServiceIcon({ service, iconSize = 20, large = false }: ServiceIconProps) {
  return (
    <span className={cx(styles.serviceIcon, large && styles.serviceIconLarge)} aria-hidden="true">
      <Icon name={serviceIcon(service)} size={large ? 22 : iconSize} />
    </span>
  )
}
