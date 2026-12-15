import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { LoadError } from '@/components/ui/LoadError'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { TextField } from '@/components/ui/TextField'
import { useAuth } from '@/features/auth'
import { useApiQuery } from '@/hooks/useApiQuery'
import { settingsApi } from '@/api/settings'
import styles from './Settings.module.css'

interface DeleteAccountDialogProps {
  onClose: () => void
  onExport: () => void
}

export function DeleteAccountDialog({ onClose, onExport }: DeleteAccountDialogProps) {
  const { t, i18n } = useTranslation()
  const { signOut } = useAuth()
  const summary = useApiQuery((signal) => settingsApi.summary(signal), [i18n.language])
  const [step, setStep] = useState<'review' | 'confirm'>('review')
  const [typed, setTyped] = useState('')
  const stepRef = useRef<HTMLParagraphElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const shownStep = useRef(step)

  useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    if (step === 'confirm') formRef.current?.querySelector('input')?.focus()
    else stepRef.current?.focus()
  }, [step])
  const [mismatch, setMismatch] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const word = t('settings.delete.word')
  const formId = 'delete-account-form'

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (typed.trim() !== word) {
      setMismatch(true)
      return
    }
    setMismatch(false)
    setFailed(false)
    setPending(true)
    try {
      await settingsApi.deleteAccount(word)
      await signOut({ serverEnded: true, notice: t('settings.delete.done') })
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  const list = (items: string[]) =>
    new Intl.ListFormat(i18n.language, { style: 'long', type: 'conjunction' }).format(items)

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(step === 'review' ? 'settings.delete.title' : 'settings.delete.confirmTitle')}
      icon="trash"
      tone="danger"
      actions={
        step === 'review' ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button key="continue" danger onClick={() => setStep('confirm')}>
              {t('settings.delete.continue')}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setStep('review')}>
              {t('common.back')}
            </Button>
            <Button key="submit" type="submit" form={formId} danger icon="trash" loading={pending}>
              {t('settings.delete.confirm')}
            </Button>
          </>
        )
      }
    >
      <p ref={stepRef} tabIndex={-1} className={styles.stepLabel}>
        {t('settings.delete.step', { step: step === 'review' ? 1 : 2, total: 2 })}
      </p>
      {step === 'review' ? (
        <>
          <p>{t('settings.delete.intro')}</p>
          {summary.state.status === 'loading' && <Skeleton rows={2} />}
          {summary.state.status === 'error' && <LoadError error={summary.state.error} onRetry={summary.reload} />}
          {summary.state.status === 'success' && (
            <ul className={styles.erased}>
              <li>{t('settings.delete.workflows', { count: summary.state.data.workflows })}</li>
              <li>{t('settings.delete.runs', { count: summary.state.data.runs })}</li>
              <li>{t('settings.delete.profile')}</li>
              {summary.state.data.services.length > 0 && (
                <li>
                  {t('settings.delete.services', {
                    count: summary.state.data.services.length,
                    list: list(summary.state.data.services),
                  })}
                </li>
              )}
            </ul>
          )}
          <p className={styles.copy}>
            <Icon name="lock" size={16} />
            <span>{t('settings.delete.copy')}</span>
            <button type="button" className={styles.inlineLink} onClick={onExport}>
              {t('settings.delete.copyLink')}
            </button>
          </p>
        </>
      ) : (
        <>
          <p>{t('settings.delete.irreversible')}</p>
          <form id={formId} ref={formRef} noValidate onSubmit={(event) => void onSubmit(event)}>
            <TextField
              label={t('settings.delete.confirmLabel', { word })}
              name="confirmation"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              error={mismatch ? t('settings.delete.mismatch', { word }) : undefined}
            />
          </form>
          {failed && (
            <Notice tone="danger" live="assertive">
              {t('settings.delete.error')}
            </Notice>
          )}
        </>
      )}
    </Dialog>
  )
}
