import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { demoMode } from '@/demo'
import styles from './NotFound.module.css'

interface Section {
  id: string
  title: string
  paragraphs: string[]
}

export function LegalDocument({ title, section }: { title: string; section: 'privacy' | 'terms' | 'notice' }) {
  const { t } = useTranslation()
  const key = `legal.documents.${section}`
  const sections = t(`${key}.sections`, { returnObjects: true }) as Section[]
  return (
    <article className={styles.document}>
      <header>
        <p className={styles.date}>{t('legal.updated')}</p>
        <h1 className={styles.title}>{title}</h1>
        <p>{t(`${key}.intro`)}</p>
      </header>
      <aside className={styles.summary}>
        <strong>{t(demoMode ? 'legal.demo' : 'legal.server')}</strong>
        <p>{t(demoMode ? 'legal.testWarning' : 'legal.serverWarning')}</p>
      </aside>
      <nav aria-label={t('legal.contents')} className={styles.toc}>
        <ol className={styles.contents}>
          {sections.map(({ id, title }) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ol>
      </nav>
      <div className={styles.body}>
        {sections.map(({ id, title, paragraphs }) => (
          <section key={id} id={id} tabIndex={-1}>
            <h2>{title}</h2>
            {paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
            {id === 'controls' && <Link to="/settings/data">{t('legal.manage')}</Link>}
            {id === 'requests' && (
              <>
                <a href="https://www.cnil.fr/fr/mes-demarches/les-droits-pour-maitriser-vos-donnees-personnelles">
                  {t('legal.rights')}
                </a>
                <a href="https://www.cnil.fr/fr/plaintes">{t('legal.complaint')}</a>
              </>
            )}
            {id === 'storage' && (
              <a href="https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi">{t('legal.trackers')}</a>
            )}
          </section>
        ))}
        <ButtonLink to="/" variant="secondary">
          {t('legal.backHome')}
        </ButtonLink>
      </div>
    </article>
  )
}
