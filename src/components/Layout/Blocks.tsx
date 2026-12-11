import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Layout.module.css'

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(styles.card, className)}>{children}</div>
}

export type GridMin = 150 | 160 | 200 | 220 | 240 | 260 | 300
export type GridGap = 12 | 16 | 20

export function Grid({ children, min = 220, gap = 16 }: { children: ReactNode; min?: GridMin; gap?: GridGap }) {
  return <div className={cx(styles.grid, styles[`min${min}`], styles[`gap${gap}`])}>{children}</div>
}

export function Stack({ children, gap = 24 }: { children: ReactNode; gap?: 8 | 12 | 16 | 24 | 32 | 36 }) {
  return <div className={cx(styles.stack, styles[`stack${gap}`])}>{children}</div>
}

export interface FactItem {
  label: ReactNode
  value: ReactNode
}

export function Facts({ items }: { items: readonly FactItem[] }) {
  return (
    <dl className={styles.facts}>
      {items.map((item, index) => (
        <div key={index} className={styles.fact}>
          <dt className={styles.factLabel}>{item.label}</dt>
          <dd className={styles.factValue}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Lines({ items }: { items: readonly FactItem[] }) {
  return (
    <div className={styles.lines}>
      {items.map((item, index) => (
        <div key={index} className={styles.line}>
          <span>{item.label}</span>
          <span className={styles.lineValue}>{item.value}</span>
        </div>
      ))}
    </div>
  )
}

export function Rows({ children }: { children: ReactNode }) {
  return <ul className={styles.rows}>{children}</ul>
}

export function Row({ children }: { children: ReactNode }) {
  return <li className={styles.row}>{children}</li>
}

export function TwoColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className={styles.twoColumns}>
      <div className={styles.columnMain}>{main}</div>
      <aside className={styles.columnSide}>{side}</aside>
    </div>
  )
}

export function SideCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.sideCard}>
      <h2 className={styles.sideCardTitle}>{title}</h2>
      {children}
    </div>
  )
}

export function Muted({ children, size = 14 }: { children: ReactNode; size?: 14 | 15 | 16 }) {
  return <span className={cx(styles.muted, styles[`muted${size}`])}>{children}</span>
}

export function TwoLine({ title, sub }: { title: ReactNode; sub: ReactNode }) {
  return (
    <>
      <div>{title}</div>
      <div className={styles.twoLineSub}>{sub}</div>
    </>
  )
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className={styles.srOnly}>{children}</span>
}
