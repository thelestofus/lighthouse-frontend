import type { ReactNode } from 'react'
import styles from './Files.module.css'

export interface SummaryLinesProps {
  items: ReadonlyArray<readonly [ReactNode, ReactNode]>
}

export function SummaryLines({ items }: SummaryLinesProps) {
  return (
    <div>
      {items.map(([label, value], index) => (
        <div key={index} className={styles.summaryRow}>
          <span className={styles.summaryLabel}>{label}</span>
          <span className={styles.summaryValue}>{value}</span>
        </div>
      ))}
    </div>
  )
}
