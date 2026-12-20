import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { Icon } from '@/components/ui/Icon'
import type { Language } from '@/i18n'
import type { ThemePreference } from '@/theme/theme'
import { PreferenceSwitch } from '../PreferenceSwitch'
import { initials } from './navItems'
import styles from './AppNavBar.module.css'

export interface AccountMenuProps {
  username: string
  email: string
  onSignOut: () => void
  onSavePreferences: (preferences: { language?: Language; theme?: ThemePreference }) => void
  placement?: 'top' | 'side'
}

export function AccountAvatar({ username, email, onSignOut, onSavePreferences, placement = 'top' }: AccountMenuProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={styles.account} ref={wrapRef} data-placement={placement}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.avatar}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t('nav.account', { name: username, initials: initials(username) })}
        onClick={() => setOpen((current) => !current)}
      >
        {placement === 'side' ? (
          <>
            <span className={styles.avatarInitials} aria-hidden="true">
              {initials(username)}
            </span>
            <span className={styles.avatarName} aria-hidden="true">
              {username}
            </span>
          </>
        ) : (
          <span aria-hidden="true">{initials(username)}</span>
        )}
      </button>
      <div id={panelId} className={styles.panel} hidden={!open}>
        <div className={styles.identity}>
          <span className={styles.panelAvatar} aria-hidden="true">
            {initials(username)}
          </span>
          <span className={styles.identityText}>
            <span className={styles.identityName}>{username}</span>
            <span className={styles.identityEmail}>{email}</span>
          </span>
        </div>
        <Link to="/settings" className={styles.panelLink}>
          <Icon name="settings" size={18} />
          {t('nav.settings')}
        </Link>
        <div className={styles.panelPrefs}>
          <span className={styles.panelLabel}>{t('nav.display')}</span>
          <PreferenceSwitch onSave={onSavePreferences} />
        </div>
        <button type="button" className={styles.signOut} onClick={onSignOut}>
          <Icon name="logout" size={18} />
          {t('settings.session.logout')}
        </button>
      </div>
    </div>
  )
}
