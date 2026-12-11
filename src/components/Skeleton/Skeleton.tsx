import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import styles from './Skeleton.module.css'

export function Skeleton({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div role="status" aria-label={t('Loading')} className={styles.region}>
      {children}
    </div>
  )
}

export type SkeletonBarSize = 'line' | 'title'

export interface SkeletonBarProps {
  width?: number
  size?: SkeletonBarSize
}

export function SkeletonBar({ width = 100, size = 'line' }: SkeletonBarProps) {
  return <div className={cx(styles.bar, styles[size], widths[`w${width}`])} />
}

export type SkeletonBoxHeight = 48 | 120 | 180 | 240

export function SkeletonBox({ height = 120 }: { height?: SkeletonBoxHeight }) {
  return <div className={cx(styles.bar, styles.box, styles[`box${height}`])} />
}
