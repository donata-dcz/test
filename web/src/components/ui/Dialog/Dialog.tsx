import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './Dialog.module.css'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  icon?: IconName
  tone?: 'neutral' | 'danger'
  children: ReactNode
  actions?: ReactNode
}

export function Dialog({ open, onClose, title, icon, tone = 'neutral', children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    return () => {
      dialog.close()
      opener?.focus()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      {open && (
        <>
          <div className={styles.header}>
            {icon && (
              <span className={cx(styles.iconCircle, styles[tone])}>
                <Icon name={icon} size={22} />
              </span>
            )}
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          </div>
          <div className={styles.body}>{children}</div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </>
      )}
    </dialog>
  )
}
