import type { Key, ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './DataTable.module.css'

export interface DataTableColumn<Row> {
  key: string
  header: ReactNode
  hideHeader?: boolean
  render: (row: Row) => ReactNode
  hideOnTablet?: boolean
  className?: string
}

interface DataTableProps<Row> {
  caption: string
  columns: DataTableColumn<Row>[]
  rows: Row[]
  getRowKey: (row: Row) => Key
  renderCard: (row: Row) => ReactNode
  getRowClassName?: (row: Row) => string | undefined
  footer?: ReactNode
  separateCards?: boolean
  className?: string
}

export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  renderCard,
  getRowClassName,
  footer,
  separateCards = false,
  className,
}: DataTableProps<Row>) {
  return (
    <div className={cx(styles.container, separateCards && styles.separate, className)}>
      <table className={styles.table}>
        <caption className="visuallyHidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cx(styles.headerCell, column.hideOnTablet && styles.desktopOnly, column.className)}
              >
                {column.hideHeader ? <span className="visuallyHidden">{column.header}</span> : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)} className={cx(styles.row, getRowClassName?.(row))}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cx(styles.cell, column.hideOnTablet && styles.desktopOnly, column.className)}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className={styles.cards} aria-label={caption}>
        {rows.map((row) => (
          <li key={getRowKey(row)} className={cx(styles.card, getRowClassName?.(row))}>
            {renderCard(row)}
          </li>
        ))}
      </ul>

      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  )
}
