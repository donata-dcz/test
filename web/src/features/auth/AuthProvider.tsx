import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { CenteredLayout, CenteredMessage } from '@/components/layout/CenteredLayout'
import { Button } from '@/components/ui/Button'
import { ApiError, onUnauthorized } from '@/api/client'
import { useTheme } from '@/hooks/useTheme'
import { authApi } from '@/api/auth'
import { AuthContext, type AuthStatus } from './authContext'
import type { User } from './types'

const LOGOUT_KEY = 'area.logoutPending'

function markLogout(userId?: string) {
  try {
    if (userId) sessionStorage.setItem(LOGOUT_KEY, userId)
    else sessionStorage.removeItem(LOGOUT_KEY)
  } catch {
    // Storage is optional. The current view still hides private data.
  }
}

function needsLogoutRetry(userId: string) {
  try {
    return sessionStorage.getItem(LOGOUT_KEY) === userId
  } catch {
    return false
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { i18n, t } = useTranslation()
  const { setPreference } = useTheme()
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<User | null>(null)

  const signingOut = useRef(false)
  const [logout, setLogout] = useState<'idle' | 'pending' | 'failed'>('idle')

  const applyPreferences = useCallback(
    (account: User) => {
      void i18n.changeLanguage(account.preferences.language)
      setPreference(account.preferences.theme)
    },
    [i18n, setPreference],
  )

  const onSessionRead = useEffectEvent(({ user: account }: { user: User | null }) => {
    if (!account) {
      markLogout()
      setStatus('anonymous')
      return
    }
    if (needsLogoutRetry(account.id)) setLogout('failed')
    else markLogout()
    setUser(account)
    setStatus('authenticated')
    applyPreferences(account)
  })

  useEffect(() => {
    const controller = new AbortController()
    authApi.session(controller.signal).then(onSessionRead, (error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setStatus('anonymous')
    })
    return () => controller.abort()
  }, [])

  useEffect(
    () =>
      onUnauthorized(() => {
        if (status !== 'authenticated' || signingOut.current) return
        setUser(null)
        setStatus('expired')
      }),
    [status],
  )

  const signIn = useCallback(
    (account: User) => {
      markLogout()
      setUser(account)
      setStatus('authenticated')
      applyPreferences(account)
    },
    [applyPreferences],
  )

  const signOut = useCallback(
    async ({ serverEnded = false, notice }: { serverEnded?: boolean; notice?: string } = {}) => {
      if (signingOut.current) return
      signingOut.current = true
      markLogout(user?.id)
      setLogout('pending')
      try {
        if (!serverEnded) await authApi.logout()
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) {
          signingOut.current = false
          setLogout('failed')
          return
        }
      }
      signingOut.current = false
      markLogout()
      setUser(null)
      setStatus('anonymous')
      void navigate('/login', { replace: true, state: notice ? { notice } : null })
    },
    [navigate, user?.id],
  )

  // Wait for the router to commit before remounting private route guards.
  if (logout === 'pending' && status === 'anonymous' && pathname === '/login') setLogout('idle')

  const value = useMemo(() => ({ status, user, signIn, signOut, updateUser: setUser }), [status, user, signIn, signOut])
  return (
    <AuthContext.Provider value={value}>
      {logout === 'idle' ? (
        children
      ) : (
        <CenteredLayout>
          {logout === 'pending' ? (
            <output>{t('common.loading')}</output>
          ) : (
            <CenteredMessage
              icon="lock"
              title={t('auth.logoutFailed')}
              actions={<Button onClick={() => void signOut()}>{t('common.retry')}</Button>}
            >
              <p role="alert">{t('auth.logoutUnconfirmed')}</p>
            </CenteredMessage>
          )}
        </CenteredLayout>
      )}
    </AuthContext.Provider>
  )
}
