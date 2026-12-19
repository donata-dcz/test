import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { Logo } from '@/components/ui/Logo'
import { useMediaQuery, MEDIA } from '@/hooks/useMediaQuery'
import { cx } from '@/utils/cx'
import { AccountAvatar, AppNavBar, type AccountMenuProps } from '../AppNavBar'
import { LegalFooter } from '../LegalLinks'
import { MobileTabBar } from '../MobileTabBar'
import styles from './AppShell.module.css'

interface AppShellProps {
  account: AccountMenuProps
  fullBleed?: boolean
  children: ReactNode
}

export function AppShell({ account, fullBleed = false, children }: AppShellProps) {
  const { t } = useTranslation()
  const isTablet = useMediaQuery(MEDIA.tablet)
  const page = useLocation().pathname.split('/').slice(0, 3).join('/')
  return (
    <div className={styles.shell}>
      {isTablet && <AppNavBar account={account} />}
      <div className={styles.column}>
        {!isTablet && (
          <header className={styles.mobileHeader}>
            <Link to="/workflows" className={styles.home} aria-label={t('nav.home')}>
              <Logo />
            </Link>
            <AccountAvatar {...account} />
          </header>
        )}
        <main id="contenu" className={cx(styles.main, fullBleed && styles.fullBleed)} tabIndex={-1}>
          <div key={page} className={styles.page}>
            {children}
          </div>
        </main>
        <LegalFooter cookieNotice />
      </div>
      {!isTablet && <MobileTabBar />}
    </div>
  )
}
