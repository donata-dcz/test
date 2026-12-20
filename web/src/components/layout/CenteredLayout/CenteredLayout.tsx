import { cx } from '@/utils/cx'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Logo } from '@/components/ui/Logo'
import { PreferenceSwitch } from '../PreferenceSwitch'
import styles from './CenteredLayout.module.css'

interface CenteredLayoutProps {
  wide?: boolean
  plain?: boolean
  children: ReactNode
  footer?: ReactNode
}

export function CenteredLayout({ children, footer, wide, plain }: CenteredLayoutProps) {
  const { t } = useTranslation()
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <Link to="/" className={styles.home} aria-label={t('nav.home')}>
          <Logo />
        </Link>
        <PreferenceSwitch />
      </header>
      <main id="contenu" className={styles.main} tabIndex={-1}>
        <div className={cx(styles.card, wide && styles.wide, plain && styles.plain)}>{children}</div>
      </main>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </div>
  )
}
