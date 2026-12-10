import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import styles from './RouteGuards.module.css'

function CheckingSession() {
  const { t } = useTranslation()
  return <output className={styles.checking}>{t('auth.checkingSession')}</output>
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <CheckingSession />
  if (status === 'anonymous')
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}

export function PublicOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  if (status === 'loading') return <CheckingSession />
  if (status === 'authenticated') return <Navigate to="/workflows" replace />
  return children
}
