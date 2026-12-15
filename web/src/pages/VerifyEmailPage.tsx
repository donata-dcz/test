import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { CenteredLayout, CenteredMessage } from '@/components/layout/CenteredLayout'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { authApi } from '@/api/auth'
import { clearHashToken, readHashToken, useAuth, verifyOnce } from '@/features/auth'
import { useCountdown } from '@/hooks/useCountdown'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

const RESEND_DELAY_MS = 60_000

export function VerifyEmailPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('auth.verify.title'))
  const [token] = useState(readHashToken)
  useEffect(clearHashToken, [])
  return token ? <ConfirmLink token={token} /> : <CheckMailbox />
}

function ConfirmLink({ token }: { token: string }) {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    verifyOnce(token).then(
      (user) => {
        if (!active) return
        signIn(user)
        void navigate('/workflows', { replace: true })
      },
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
  }, [token, signIn, navigate])

  return (
    <CenteredLayout>
      {failed ? (
        <CenteredMessage
          icon="alert-triangle"
          tone="danger"
          title={t('auth.verify.invalidTitle')}
          actions={<ButtonLink to="/login">{t('auth.verify.toLogin')}</ButtonLink>}
        >
          <p>{t('auth.verify.invalidText')}</p>
        </CenteredMessage>
      ) : (
        <CenteredMessage icon="mail" title={t('auth.verify.title')}>
          <output>{t('auth.verify.checking')}</output>
        </CenteredMessage>
      )}
    </CenteredLayout>
  )
}

function CheckMailbox() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const state = useLocation().state as { email?: string; sentAt?: number } | null
  const email = state?.email
  const [nextAllowed, setNextAllowed] = useState<number | null>(state?.sentAt ? state.sentAt + RESEND_DELAY_MS : null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const secondsLeft = useCountdown(nextAllowed)

  async function resend() {
    if (!email) return
    setPending(true)
    setMessage(null)
    try {
      await authApi.resendVerification(email)
      setNextAllowed(Date.now() + RESEND_DELAY_MS)
      setMessage({ tone: 'success', text: t('auth.verify.sent') })
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'rate-limited')
        setNextAllowed(Date.now() + (error.retryAfterSeconds ?? 60) * 1000)
      else setMessage({ tone: 'danger', text: t('common.genericError') })
    } finally {
      setPending(false)
    }
  }

  return (
    <CenteredLayout footer={t('auth.verify.spam')}>
      <CenteredMessage
        icon="mail"
        title={t('auth.verify.title')}
        actions={
          <>
            {email && (
              <Button onClick={() => void resend()} loading={pending} disabled={secondsLeft > 0}>
                {t('auth.verify.resend')}
              </Button>
            )}
            <Button variant="secondary" onClick={() => void navigate('/register', { state: { email } })}>
              {t('auth.verify.change')}
            </Button>
          </>
        }
      >
        <p>{email ? t('auth.verify.text', { email }) : t('auth.verify.textNoEmail')}</p>
      </CenteredMessage>
      {secondsLeft > 0 && (
        <Notice tone="neutral" icon="clock">
          {t('auth.verify.wait', { count: secondsLeft })}
        </Notice>
      )}
      <div aria-live="polite">{message && <Notice tone={message.tone}>{message.text}</Notice>}</div>
    </CenteredLayout>
  )
}
