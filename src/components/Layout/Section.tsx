import type { ReactNode } from 'react'
import styles from './Layout.module.css'

export interface SectionProps {
  title: ReactNode
  note?: ReactNode
  actions?: ReactNode
  children: ReactNode
}

export function Section({ title, note, actions, children }: SectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          {note && <div className={styles.note}>{note}</div>}
        </div>
        {actions && <div className={styles.sectionActions}>{actions}</div>}
      </div>
      {children}
    </section>
  )
}

export interface SubheadingProps {
  title: ReactNode
  note?: ReactNode
}

export function Subheading({ title, note }: SubheadingProps) {
  return (
    <div className={styles.subheading}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {note && <span className={styles.subheadingNote}>{note}</span>}
    </div>
  )
}
