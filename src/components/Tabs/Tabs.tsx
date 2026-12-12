import { flushSync } from 'react-dom'
import { NavLink } from 'react-router'
import type { ReactNode } from 'react'
import { prefersReducedMotion } from '../../hooks/motion'
import { cx } from '../../lib/cx'
import styles from './Tabs.module.css'

export interface TabItem {
  key: string
  label: ReactNode
  to?: string
  count?: string | number
}

export interface TabsProps {
  items: readonly TabItem[]
  active?: string
  onSelect?: (key: string) => void
}

function selectWithTransition(select: () => void) {
  if (prefersReducedMotion() || typeof document.startViewTransition !== 'function') {
    select()
    return
  }
  document.startViewTransition(() => flushSync(select))
}

function Count({ value }: { value?: string | number }) {
  if (value === undefined) return null
  return (
    <>
      {' '}
      <span className={styles.count}>{value}</span>
    </>
  )
}

function Indicator() {
  return <span aria-hidden="true" className={styles.indicator} />
}

function LinkTab({ item }: { item: TabItem & { to: string } }) {
  return (
    <NavLink to={item.to} end viewTransition aria-current="true" className={({ isActive }) => cx(styles.tab, isActive ? styles.active : styles.idle)}>
      {({ isActive }) => (
        <>
          {item.label}
          <Count value={item.count} />
          {isActive && <Indicator />}
        </>
      )}
    </NavLink>
  )
}

function ButtonTab({ item, active, onSelect }: { item: TabItem; active: boolean; onSelect?: (key: string) => void }) {
  return (
    <button
      type="button"
      aria-current={active ? 'true' : undefined}
      className={cx(styles.tab, active ? styles.active : styles.idle)}
      onClick={() => !active && onSelect && selectWithTransition(() => onSelect(item.key))}
    >
      {item.label}
      <Count value={item.count} />
      {active && <Indicator />}
    </button>
  )
}

export function Tabs({ items, active, onSelect }: TabsProps) {
  return (
    <div className={styles.tabs}>
      {items.map((item) =>
        item.to ? <LinkTab key={item.key} item={{ ...item, to: item.to }} /> : <ButtonTab key={item.key} item={item} active={item.key === active} onSelect={onSelect} />,
      )}
    </div>
  )
}

export function TabPanel({ children }: { children: ReactNode }) {
  return <div className={styles.panel}>{children}</div>
}
