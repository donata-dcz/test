import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import styles from './LegalLinks.module.css'

const documents = ['privacy', 'terms', 'notice'] as const

export function LegalLinks({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('legal.label')} className={className}>
      <ul className={styles.links}>
        {documents.map((document) => (
          <li key={document}>
            <NavLink to={`/legal/${document}`}>{t(`legal.${document}`)}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function LegalFooter({ cookieNotice = false }: { cookieNotice?: boolean }) {
  const { t } = useTranslation()
  return (
    <footer className={styles.footer}>
      {cookieNotice && <p>{t('legal.cookies')}</p>}
      <LegalLinks />
    </footer>
  )
}
