import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Logo } from '@/components/ui/Logo'

interface AuthHomeLinkProps {
  tone?: 'default' | 'panel'
  className?: string
  guarded: boolean
}

export function AuthHomeLink({ tone, className, guarded }: AuthHomeLinkProps) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)

  if (pathname === '/login') return <Logo tone={tone} className={className} />
  return (
    <>
      <Link
        to="/login"
        className={className}
        aria-label={t('auth.backToLogin')}
        onClick={(event) => {
          if (!guarded) return
          event.preventDefault()
          setConfirming(true)
        }}
      >
        <Logo tone={tone} />
      </Link>
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t('auth.leave.title')}
        icon="alert-triangle"
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              {t('auth.leave.stay')}
            </Button>
            <Button onClick={() => void navigate('/login')}>{t('auth.leave.confirm')}</Button>
          </>
        }
      >
        <p>{t('auth.leave.text')}</p>
      </Dialog>
    </>
  )
}
