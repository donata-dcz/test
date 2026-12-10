import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { initials } from '@/components/layout/AppNavBar/navItems'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useAuth } from '@/features/auth'
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery'
import { useTheme } from '@/hooks/useTheme'
import { cx } from '@/utils/cx'
import { passwordAge } from '../passwordAge'
import { SECTIONS, type SettingsSection } from '../sections'
import { DataSection } from './DataSection'
import { DisplaySection } from './DisplaySection'
import { ProfileSection } from './ProfileSection'
import { SecuritySection } from './SecuritySection'
import { SessionSection } from './SessionSection'
import styles from './Settings.module.css'

const VIEWS: Record<SettingsSection, () => ReactNode> = {
  profile: ProfileSection,
  display: DisplaySection,
  security: SecuritySection,
  data: DataSection,
  session: SessionSection,
}

const ICONS: Record<SettingsSection, IconName> = {
  profile: 'user',
  display: 'sun',
  security: 'lock',
  data: 'braces',
  session: 'logout',
}

function scrollToSection(section: SettingsSection, instant: boolean) {
  const target = document.getElementById(section)
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target?.scrollIntoView({ block: 'start', behavior: instant || reduced ? 'auto' : 'smooth' })
  target?.focus({ preventScroll: true })
}

function useVisibleSection(enabled: boolean, chosen: SettingsSection): SettingsSection {
  const [visible, setVisible] = useState(chosen)
  const pinned = useRef(false)
  const [lastChosen, setLastChosen] = useState(chosen)
  if (chosen !== lastChosen) {
    setLastChosen(chosen)
    setVisible(chosen)
  }
  useEffect(() => {
    pinned.current = true
  }, [chosen])
  useEffect(() => {
    if (!enabled) return
    let frame = 0
    let release = 0
    const update = () => {
      frame = 0
      if (pinned.current) return
      const line = window.innerHeight / 3
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let found: SettingsSection = SECTIONS[0]
      for (const section of SECTIONS) {
        const top = document.getElementById(section)?.getBoundingClientRect().top
        if (top !== undefined && top <= line) found = section
      }
      setVisible(atBottom ? SECTIONS[SECTIONS.length - 1] : found)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
      window.clearTimeout(release)
      release = window.setTimeout(() => (pinned.current = false), 150)
    }
    const onWheel = () => (pinned.current = false)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchmove', onWheel, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchmove', onWheel)
      cancelAnimationFrame(frame)
      window.clearTimeout(release)
    }
  }, [enabled])
  return visible
}

const TITLES: Record<SettingsSection, string> = {
  profile: 'settings.profile.title',
  display: 'settings.display.title',
  security: 'settings.security.title',
  data: 'settings.data.title',
  session: 'settings.session.title',
}

export function SettingsView({ section }: { section?: string }) {
  const { t } = useTranslation()
  const isTablet = useMediaQuery(MEDIA.tablet)
  const isDesktop = useMediaQuery(MEDIA.desktop)
  const current = (SECTIONS as string[]).includes(section ?? '') ? (section as SettingsSection) : undefined

  const visible = useVisibleSection(isDesktop, current ?? 'profile')
  const firstScroll = useRef(true)

  useEffect(() => {
    if (!current || !isTablet) return
    scrollToSection(current, firstScroll.current)
    firstScroll.current = false
  }, [current, isTablet])
  if (!isTablet && current) {
    const View = VIEWS[current]
    return (
      <div className={styles.single}>
        <Link to="/settings" className={styles.back}>
          <Icon name="chevron-right" size={16} className={styles.backIcon} />
          {t('settings.back')}
        </Link>
        <h1 className="visuallyHidden">{t(TITLES[current])}</h1>
        <View />
      </div>
    )
  }

  return (
    <>
      <PageHeader title={t('settings.title')} description={isTablet ? t('settings.intro') : undefined} />
      {isTablet ? (
        <div className={styles.layout}>
          {isDesktop && (
            <nav className={styles.subnav} aria-label={t('settings.sections')}>
              <ul data-index={SECTIONS.indexOf(visible)}>
                <li className={styles.subnavIndicator} aria-hidden="true" />
                {SECTIONS.map((item) => (
                  <li key={item}>
                    <Link
                      to={`/settings/${item}`}
                      className={cx(styles.subnavLink, visible === item && styles.subnavActive)}
                      aria-current={visible === item ? 'location' : undefined}
                      onClick={(event) => {
                        if (item !== current) return
                        event.preventDefault()
                        scrollToSection(item, false)
                      }}
                    >
                      <Icon name={ICONS[item]} size={18} />
                      {t(TITLES[item])}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className={styles.sections}>
            {SECTIONS.map((item) => {
              const View = VIEWS[item]
              return <View key={item} />
            })}
          </div>
        </div>
      ) : (
        <SettingsIndex />
      )}
    </>
  )
}

function IndexLink({
  to,
  label,
  value,
  danger = false,
}: {
  to: string
  label: string
  value?: string
  danger?: boolean
}) {
  return (
    <li>
      <Link to={to} className={cx(styles.indexLink, danger && styles.danger)}>
        <span className={styles.indexLabel}>{label}</span>
        {value && <span className={styles.indexValue}>{value}</span>}
        <Icon name="chevron-right" size={18} />
      </Link>
    </li>
  )
}

function SettingsIndex() {
  const { t, i18n } = useTranslation()
  const { user, signOut } = useAuth()
  const { preference } = useTheme()
  const [pending, setPending] = useState(false)
  if (!user) return null
  const groups: { title: string; links: { to: string; label: string; value?: string; danger?: boolean }[] }[] = [
    {
      title: t('settings.display.title'),
      links: [
        { to: '/settings/display', label: t('settings.display.language'), value: t(`language.${i18n.language}`) },
        {
          to: '/settings/display',
          label: t('settings.display.theme'),
          value: t(`settings.display.themes.${preference}`),
        },
      ],
    },
    {
      title: t('settings.security.title'),
      links: [
        {
          to: '/settings/security',
          label: t('settings.security.password'),
          value: user.password_changed_at
            ? t('settings.security.changedAgo', { when: passwordAge(user.password_changed_at, i18n.language) })
            : undefined,
        },
        {
          to: '/settings/security',
          label: t('settings.security.google'),
          value: user.oidc ? t('settings.security.linked') : t('settings.security.notLinked'),
        },
      ],
    },
    {
      title: t('settings.data.title'),
      links: [
        { to: '/settings/data', label: t('settings.data.kept') },
        { to: '/settings/data', label: t('settings.data.export'), value: t('settings.summaryValues.json') },
        { to: '/settings/data', label: t('settings.data.delete'), danger: true },
      ],
    },
  ]
  return (
    <div className={styles.index}>
      <Link to="/settings/profile" className={styles.profileLink}>
        <span className={styles.avatar} aria-hidden="true">
          {initials(user.username)}
        </span>
        <span className={styles.profileText}>
          <span className={styles.indexLabel}>{user.username}</span>
          <span className={styles.indexValue}>{user.email}</span>
        </span>
        <Icon name="chevron-right" size={18} />
        <span className="visuallyHidden">{t('settings.profile.title')}</span>
      </Link>
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className={styles.group}>
          <h2 className={styles.groupTitle}>{group.title}</h2>
          <ul className={styles.indexList}>
            {group.links.map((link) => (
              <IndexLink key={link.label} {...link} />
            ))}
          </ul>
        </section>
      ))}
      <Button
        variant="secondary"
        icon="logout"
        fullWidth
        loading={pending}
        onClick={() => {
          setPending(true)
          void signOut()
        }}
      >
        {t('settings.session.logout')}
      </Button>
      <p className={styles.version}>{t('settings.session.version', { version: __APP_VERSION__ })}</p>
    </div>
  )
}
