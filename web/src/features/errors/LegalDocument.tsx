import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import styles from './NotFound.module.css'

export function LegalDocument({ title }: { title: string }) {
  const { t } = useTranslation()
  return (
    <div className={styles.notFound}>
      <h1 className={styles.title}>{title}</h1>
      <Notice tone="warning">{t('legal.pending')}</Notice>
      <ButtonLink to="/" variant="secondary">
        {t('legal.backHome')}
      </ButtonLink>
    </div>
  )
}
