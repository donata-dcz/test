import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '../Icon'
import styles from './Menu.module.css'

export type MenuItem =
  | { label: string; icon?: IconName; to: string; danger?: boolean }
  | { label: string; icon?: IconName; onSelect: () => void; danger?: boolean }

interface MenuProps {
  label: string
  items: MenuItem[]
  trigger?: ReactNode
  className?: string
}

export function Menu({ label, items, trigger, className }: MenuProps) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const focusItem = (index: number) => {
    const entries = listRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
    if (!entries?.length) return
    entries[(index + entries.length) % entries.length].focus()
  }

  useEffect(() => {
    if (!open) return
    focusItem(0)
    const onPointer = (event: PointerEvent) => {
      if (!listRef.current?.contains(event.target as Node) && !buttonRef.current?.contains(event.target as Node))
        setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  const close = (giveFocusBack: boolean) => {
    setOpen(false)
    if (giveFocusBack) buttonRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const entries = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const current = entries.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'ArrowDown') focusItem(current + 1)
    else if (event.key === 'ArrowUp') focusItem(current - 1)
    else if (event.key === 'Home') focusItem(0)
    else if (event.key === 'End') focusItem(entries.length - 1)
    else if (event.key === 'Escape') close(true)
    else if (event.key === 'Tab') close(false)
    else return
    if (event.key !== 'Tab') event.preventDefault()
  }

  return (
    <div className={cx(styles.menu, className)}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        {trigger ?? <Icon name="dots" size={20} />}
      </button>
      {open && (
        <ul id={menuId} ref={listRef} role="menu" aria-label={label} className={styles.list} onKeyDown={onKeyDown}>
          {items.map((item) => (
            <li key={item.label} role="none">
              {'to' in item ? (
                <Link
                  to={item.to}
                  role="menuitem"
                  tabIndex={-1}
                  className={cx(styles.item, item.danger && styles.danger)}
                >
                  {item.icon && <Icon name={item.icon} size={18} />}
                  {item.label}
                </Link>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={cx(styles.item, item.danger && styles.danger)}
                  onClick={() => {
                    close(true)
                    item.onSelect()
                  }}
                >
                  {item.icon && <Icon name={item.icon} size={18} />}
                  {item.label}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
