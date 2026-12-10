import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { Button } from '../Button'
import { Notice } from '../Notice'
import styles from './LoadError.module.css'

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation()
  const message =
    error instanceof ApiError && error.kind === 'network' ? t('common.networkError') : t('common.loadError')
  return (
    <Notice tone="danger" live="assertive">
      <div className={styles.content}>
        <p>{message}</p>
        <Button variant="secondary" icon="refresh" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      </div>
    </Notice>
  )
}
