import { useRef, type ReactNode } from 'react'
import { LegalFooter } from '../LegalLinks'
import { PreferenceSwitch } from '../PreferenceSwitch'
import { AuthHomeLink } from './AuthHomeLink'
import { useTypedIn } from './useTypedIn'
import styles from './AuthLayout.module.css'

interface AuthLayoutProps {
  cookieNotice?: boolean
  children: ReactNode
}

/** One centred card on a light background: the logo, the form, nothing else. */
export function AuthLayout({ cookieNotice = false, children }: AuthLayoutProps) {
  const mainRef = useRef<HTMLElement>(null)
  const typed = useTypedIn(mainRef)
  return (
    <div className={styles.layout}>
      <header className={styles.top}>
        <AuthHomeLink className={styles.logo} guarded={typed} />
        <PreferenceSwitch />
      </header>
      <main id="contenu" ref={mainRef} className={styles.main} tabIndex={-1}>
        <div className={styles.form}>{children}</div>
      </main>
      <LegalFooter cookieNotice={cookieNotice} />
    </div>
  )
}
