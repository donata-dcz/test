import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/Button'
import styles from './NotFound.module.css'

export function NotFound({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation()
  return (
    <div className={styles.notFound}>
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 className={styles.title}>{t('notFound.title')}</h1>
      <p className={styles.text}>{t('notFound.text')}</p>
      <div className={styles.actions}>
        {signedIn ? (
          <>
            <ButtonLink to="/workflows">{t('notFound.toWorkflows')}</ButtonLink>
            <ButtonLink to="/history" variant="secondary">
              {t('notFound.toHistory')}
            </ButtonLink>
          </>
        ) : (
          <ButtonLink to="/login">{t('notFound.toLogin')}</ButtonLink>
        )}
      </div>
    </div>
  )
}
