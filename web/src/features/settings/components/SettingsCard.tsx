import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import type { SettingsSection } from '../sections'
import styles from './Settings.module.css'

interface SettingsCardProps {
  section: SettingsSection
  title: string
  text?: string
  icon?: IconName
  danger?: boolean
  children: ReactNode
}

export function SettingsCard({ section, title, text, icon, danger = false, children }: SettingsCardProps) {
  return (
    <section
      id={section}
      className={cx(styles.card, danger && styles.dangerCard)}
      aria-labelledby={`${section}-title`}
      tabIndex={-1}
    >
      <header className={styles.cardHeader}>
        <h2 id={`${section}-title`} className={styles.cardTitle}>
          {icon && <Icon name={icon} size={20} className={styles.cardIcon} />}
          {title}
        </h2>
        {text && <p className={styles.cardText}>{text}</p>}
      </header>
      <div className={styles.cardBody}>{children}</div>
    </section>
  )
}

interface SettingRowProps {
  label: ReactNode
  help?: ReactNode
  control?: ReactNode
  icon?: ReactNode
  danger?: boolean
  divided?: boolean
}

export function SettingRow({ label, help, control, icon, danger = false, divided = false }: SettingRowProps) {
  return (
    <div className={cx(styles.row, divided && styles.divided)}>
      {icon}
      <div className={styles.rowText}>
        <p className={cx(styles.rowLabel, danger && styles.danger)}>{label}</p>
        {help && <p className={styles.rowHelp}>{help}</p>}
      </div>
      {control && <div className={styles.rowControl}>{control}</div>}
    </div>
  )
}
