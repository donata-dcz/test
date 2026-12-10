import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router'
import { CenteredMessage } from '@/components/layout/CenteredLayout'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { Notice } from '@/components/ui/Notice'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useCatalog } from '../hooks/useCatalog'
import { useConnectService } from '../hooks/useConnectService'
import { callbackOnce } from '../oauthOnce'
import { ServiceIcon } from './ServiceIcon'
import styles from './OAuthCallback.module.css'

type Outcome = { kind: 'pending' } | { kind: 'denied'; code: string } | { kind: 'failed' }

function readParams(search: string): Outcome & { code?: string; state?: string } {
  const params = new URLSearchParams(search)
  const error = params.get('error')
  if (error) return { kind: 'denied', code: error }
  const code = params.get('code')
  const state = params.get('state')
  return code && state ? { kind: 'pending', code, state } : { kind: 'failed' }
}

export function OAuthCallback() {
  const { t } = useTranslation()
  const { service = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const catalog = useCatalog()
  const { connect, pending, failed: retryFailed } = useConnectService()
  const [initial] = useState(() => readParams(location.search))
  const [outcome, setOutcome] = useState<Outcome>(initial.kind === 'pending' ? { kind: 'pending' } : initial)
  const title =
    (catalog.state.status === 'success' && catalog.state.data.find((item) => item.name === service)?.title) || service

  useDocumentTitle(
    outcome.kind === 'denied'
      ? t('oauth.deniedTitle', { service: title })
      : outcome.kind === 'failed'
        ? t('oauth.failedTitle', { service: title })
        : t('oauth.title', { service: title }),
  )

  useEffect(() => {
    if (location.search) navigate(location.pathname, { replace: true })
  }, [location.pathname, location.search, navigate])

  useEffect(() => {
    if (initial.kind !== 'pending' || !initial.code || !initial.state) return
    let active = true
    callbackOnce(service, initial.code, initial.state).then(
      () => {
        if (active) navigate('/services', { replace: true, state: { connected: service } })
      },
      () => {
        if (active) setOutcome({ kind: 'failed' })
      },
    )
    return () => {
      active = false
    }
  }, [initial, service, navigate])

  if (outcome.kind === 'pending')
    return (
      <CenteredMessage
        icon="plug-connected"
        centered
        title={t('oauth.title', { service: title })}
        visual={
          <span className={styles.visual} aria-hidden="true">
            <span className={styles.circle}>
              <Logo markOnly />
            </span>
            <span className={styles.dots}>
              <span />
              <span />
              <span />
            </span>
            <ServiceIcon service={service} large />
          </span>
        }
      >
        <p>{t('oauth.text', { service: title })}</p>
        <div className={styles.progress}>
          <progress className={styles.bar} max={3} value={2} aria-label={t('oauth.progress')} />
          <div className={styles.progressText}>
            <span>{t('oauth.step2')}</span>
            <span>{t('oauth.stepOf', { step: 2, total: 3 })}</span>
          </div>
        </div>
        <p className={styles.keepOpen}>{t('oauth.keepOpen')}</p>
      </CenteredMessage>
    )

  const denied = outcome.kind === 'denied'
  return (
    <CenteredMessage
      icon="alert-triangle"
      tone="danger"
      title={t(denied ? 'oauth.deniedTitle' : 'oauth.failedTitle', { service: title })}
      actions={
        <>
          <Button icon="refresh" loading={pending === service} onClick={() => void connect(service)}>
            {t('common.retry')}
          </Button>
          <ButtonLink to="/services" variant="secondary">
            {t('oauth.backToServices')}
          </ButtonLink>
        </>
      }
    >
      <p>{t(denied ? 'oauth.deniedText' : 'oauth.failedText', { service: title })}</p>
      {denied && (
        <p className={styles.answer}>
          {t('oauth.providerAnswer', { service: title })} <code>{outcome.code}</code>
        </p>
      )}
      {retryFailed && (
        <Notice tone="danger" live="assertive">
          {t('services.connectError', { service: title })}
        </Notice>
      )}
    </CenteredMessage>
  )
}
