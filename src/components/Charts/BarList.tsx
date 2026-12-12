import { Link } from 'react-router'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import styles from './BarList.module.css'

export interface BarItem {
  key: string
  label: string
  value: number
  display: string
  href?: string
}

export interface BarListProps {
  caption: string
  labelHeader: string
  valueLabel: string
  items: readonly BarItem[]
  highlight?: string
  reference?: { value: number; label: ReactNode }
}

function percentOf(value: number, max: number): number {
  if (max <= 0) return 0
  return Math.max(value > 0 ? 1 : 0, Math.min(100, Math.round((value / max) * 100)))
}

export function BarList({ caption, labelHeader, valueLabel, items, highlight, reference }: BarListProps) {
  const max = Math.max(...items.map((item) => item.value), reference?.value ?? 0)
  return (
    <div className={styles.root}>
      <table className={cx(styles.table, highlight !== undefined && styles.dimmed)}>
        <caption className={styles.caption}>{caption}</caption>
        <thead className={styles.head}>
          <tr>
            <th scope="col">{labelHeader}</th>
            <th scope="col">{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.key} className={cx(styles.row, item.key === highlight && styles.highlight)}>
              <th scope="row" className={styles.label}>
                {item.href ? (
                  <Link to={item.href} className={styles.link}>
                    {item.label}
                  </Link>
                ) : (
                  item.label
                )}
              </th>
              <td className={styles.barCell}>
                <span className={styles.track}>
                  <span aria-hidden="true" className={cx(styles.bar, widths[`w${percentOf(item.value, max)}`])} />
                  {reference && <span aria-hidden="true" className={cx(styles.reference, widths[`w${percentOf(reference.value, max)}`])} />}
                </span>
                <span className={styles.value}>{item.display}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {reference && (
        <p className={styles.legend}>
          <span aria-hidden="true" className={styles.legendMark} />
          {reference.label}
        </p>
      )}
    </div>
  )
}
