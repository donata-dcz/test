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
  if (status !== 'authenticated') {
    const from = location.pathname + location.search + location.hash
    return <Navigate to={status === 'expired' ? '/session-expired' : '/login'} replace state={{ from }} />
  }
  return children
}

export function PublicOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const { state } = useLocation()
  if (status === 'loading') return <CheckingSession />
  if (status === 'authenticated') {
    const from = (state as { from?: string } | null)?.from
    const internal = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.includes('\\')
    return <Navigate to={internal ? from : '/workflows'} replace />
  }
  return children
}
