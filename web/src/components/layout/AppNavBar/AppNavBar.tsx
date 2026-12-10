import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { cx } from '@/utils/cx'
import { AccountAvatar, type AccountMenuProps } from './AccountAvatar'
import { NAV_ITEMS } from './navItems'
import styles from './AppNavBar.module.css'

export function AppNavBar({ account }: { account: AccountMenuProps }) {
  const { t } = useTranslation()
  return (
    <header className={styles.bar}>
      <Link to="/workflows" className={styles.home} aria-label={t('nav.home')}>
        <Logo />
      </Link>
      <nav aria-label={t('nav.label')} className={styles.nav}>
        <ul className={styles.tabs}>
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} className={({ isActive }) => cx(styles.tab, isActive && styles.active)}>
                {t(item.label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.actions}>
        <ButtonLink to="/workflows/new" icon="plus" className={styles.createFull}>
          {t('nav.createWorkflow')}
        </ButtonLink>
        <ButtonLink
          to="/workflows/new"
          icon="plus"
          iconOnly
          aria-label={t('nav.createWorkflow')}
          className={styles.createIcon}
        />
        <AccountAvatar {...account} />
      </div>
    </header>
  )
}
