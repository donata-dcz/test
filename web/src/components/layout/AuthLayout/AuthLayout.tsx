import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LegalLinks } from '../LegalLinks'
import { PreferenceSwitch } from '../PreferenceSwitch'
import { AuthHomeLink } from './AuthHomeLink'
import { useTypedIn } from './useTypedIn'
import styles from './AuthLayout.module.css'

interface AuthLayoutProps {
  tagline: string
  taglineText: string
  cookieNotice?: boolean
  children: ReactNode
}

export function AuthLayout({ tagline, taglineText, cookieNotice = false, children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const mainRef = useRef<HTMLElement>(null)
  const typed = useTypedIn(mainRef)
  return (
    <div className={styles.layout}>
      <aside className={styles.panel}>
        <AuthHomeLink tone="panel" className={styles.homeLink} guarded={typed} />
        <div className={styles.tagline}>
          <p className={styles.taglineTitle}>{tagline}</p>
          <p className={styles.taglineText}>{taglineText}</p>
        </div>
        <p className={styles.project}>{t('legal.project')}</p>
      </aside>

      <div className={styles.content}>
        <header className={styles.top}>
          <AuthHomeLink className={styles.mobileLogo} guarded={typed} />
          <PreferenceSwitch />
        </header>
        <main id="contenu" ref={mainRef} className={styles.main} tabIndex={-1}>
          <div className={styles.form}>{children}</div>
        </main>
        <footer className={styles.footer}>
          {cookieNotice && <p>{t('legal.cookies')}</p>}
          <LegalLinks />
        </footer>
      </div>
    </div>
  )
}
