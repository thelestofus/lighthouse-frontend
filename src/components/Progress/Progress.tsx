import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import styles from './Progress.module.css'
import type { ReactNode } from 'react'

export interface ProgressProps {
  percent: number
  label: ReactNode
  width?: 120 | 160 | 320
}

function percentClass(percent: number): string {
  const whole = Math.min(100, Math.max(0, Math.round(percent)))
  return widths[`w${whole}`]
}

export function Progress({ percent, label, width = 120 }: ProgressProps) {
  return (
    <div className={styles.progress}>
      <div aria-hidden="true" className={cx(styles.track, styles[`track${width}`])}>
        <div className={cx(styles.bar, percentClass(percent))} />
      </div>
      <span className={styles.label}>{label}</span>
    </div>
  )
}
