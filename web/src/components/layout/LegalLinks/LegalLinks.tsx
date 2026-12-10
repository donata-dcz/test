import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { cx } from '@/utils/cx'
import styles from './LegalLinks.module.css'

export function LegalLinks({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('legal.label')} className={cx(styles.links, className)}>
      <Link to="/legal/privacy">{t('legal.privacy')}</Link>
      <Link to="/legal/terms">{t('legal.terms')}</Link>
      <Link to="/legal/notice">{t('legal.notice')}</Link>
    </nav>
  )
}
