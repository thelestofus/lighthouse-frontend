import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Page.module.css'

export type PageWidth = 'narrow' | 'medium' | 'wide'

export interface PageProps {
  title: string
  width?: PageWidth
  children: ReactNode
}

export function Page({ title, width = 'narrow', children }: PageProps) {
  return (
    <div className={cx(styles.page, styles[width])}>
      <title>{title}</title>
      {children}
    </div>
  )
}

export interface BarePageProps {
  title: string
  children: ReactNode
  padded?: boolean
}

export function BarePage({ title, children, padded = true }: BarePageProps) {
  return (
    <div className={cx(styles.bare, padded && styles.barePadded)}>
      <title>{title}</title>
      {children}
    </div>
  )
}
