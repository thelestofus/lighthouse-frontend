import { Link } from 'react-router'
import type { ReactNode } from 'react'
import styles from './TableCells.module.css'

export function CellStrong({ children }: { children: ReactNode }) {
  return <span className={styles.strong}>{children}</span>
}

export function CellMuted({ children }: { children: ReactNode }) {
  return <span className={styles.muted}>{children}</span>
}

export function CellSub({ children }: { children: ReactNode }) {
  return <div className={styles.sub}>{children}</div>
}

export function CellLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={styles.strong}>
      {children}
    </Link>
  )
}

export function CellOpen({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={styles.open} onClick={onClick}>
      {children}
    </button>
  )
}
