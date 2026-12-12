import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import styles from './SplitBar.module.css'

export type SplitTone = 'compliant' | 'nonCompliant' | 'unknown'

export interface SplitPart {
  key: string
  label: string
  legend?: ReactNode
  value: number
  display: string
  tone: SplitTone
}

export function SplitBar({ label, parts }: { label: string; parts: readonly SplitPart[] }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const shown = parts.filter((part) => part.value > 0)
  return (
    <figure className={styles.figure}>
      <div role="img" aria-label={`${label}: ${shown.map((part) => `${part.label} ${part.display}`).join(', ')}`} className={styles.bar}>
        {shown.map((part) => (
          <span key={part.key} className={cx(styles.part, styles[part.tone], widths[`w${Math.max(1, Math.round((part.value / Math.max(total, 1)) * 100))}`])} />
        ))}
      </div>
      <figcaption className={styles.legend}>
        {parts.map((part) => (
          <span key={part.key} className={styles.item}>
            <span aria-hidden="true" className={cx(styles.swatch, styles[part.tone])} />
            {part.legend ?? <span>{part.label}</span>}
            <b className={styles.number}>{part.display}</b>
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
