import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { NAV_ITEMS } from '../AppNavBar/navItems'
import styles from './MobileTabBar.module.css'

export function MobileTabBar() {
  const { t } = useTranslation()

  return (
    <nav aria-label={t('nav.label')} className={styles.bar}>
      <ul className={styles.tabs}>
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              aria-label={t(item.label)}
              className={({ isActive }) =>
                cx(styles.tab, isActive && styles.active)
              }
            >
              <Icon name={item.icon} size={21} />
              <span className={styles.label}>{t(item.shortLabel)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
