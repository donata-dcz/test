import { cx } from '@/utils/cx'
import type { ReactNode } from 'react'
import { Logo } from '@/components/ui/Logo'
import { PreferenceSwitch } from '../PreferenceSwitch'
import styles from './CenteredLayout.module.css'

interface CenteredLayoutProps {
  wide?: boolean
  children: ReactNode
  footer?: ReactNode
}

export function CenteredLayout({ children, footer, wide }: CenteredLayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <Logo />
        <PreferenceSwitch />
      </header>
      <main id="contenu" className={styles.main} tabIndex={-1}>
        <div className={cx(styles.card, wide && styles.wide)}>{children}</div>
      </main>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </div>
  )
}
