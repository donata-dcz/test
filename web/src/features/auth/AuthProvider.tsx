import { useCallback, useEffect, useEffectEvent, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { onUnauthorized } from '@/api/client'
import { useTheme } from '@/hooks/useTheme'
import { authApi } from './api'
import { AuthContext, type AuthStatus } from './authContext'
import type { User } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const { setPreference } = useTheme()
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<User | null>(null)

  const applyPreferences = useCallback(
    (account: User) => {
      void i18n.changeLanguage(account.preferences.language)
      setPreference(account.preferences.theme)
    },
    [i18n, setPreference],
  )

  const onSessionRead = useEffectEvent(({ user: account }: { user: User | null }) => {
    if (!account) {
      setStatus('anonymous')
      return
    }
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
        if (status !== 'authenticated') return
        setUser(null)
        setStatus('anonymous')
        void navigate('/session-expired', { replace: true })
      }),
    [status, navigate],
  )

  const signIn = useCallback(
    (account: User) => {
      setUser(account)
      setStatus('authenticated')
      applyPreferences(account)
    },
    [applyPreferences],
  )

  const signOut = useCallback(
    async ({ serverEnded = false, notice }: { serverEnded?: boolean; notice?: string } = {}) => {
      try {
        if (!serverEnded) await authApi.logout()
      } finally {
        setUser(null)
        setStatus('anonymous')
        void navigate('/login', { replace: true, state: notice ? { notice } : null })
      }
    },
    [navigate],
  )

  const value = useMemo(() => ({ status, user, signIn, signOut, updateUser: setUser }), [status, user, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
