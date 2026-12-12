import type { MouseEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router'
import styles from './TableRow.module.css'

const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [role="button"], [role="checkbox"]'

export interface RowTarget {
  href?: string
  state?: unknown
  onOpen?: () => void
}

function ignored(event: MouseEvent<HTMLTableRowElement>): boolean {
  const target = event.target
  if (!(target instanceof Element)) return true
  const hit = target.closest(INTERACTIVE)
  if (hit && event.currentTarget.contains(hit)) return true
  return Boolean(window.getSelection()?.toString())
}

function HrefRow({ href, state, children }: { href: string; state?: unknown; children: ReactNode }) {
  const navigate = useNavigate()
  const onClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (ignored(event)) return
    if (event.metaKey || event.ctrlKey) {
      window.open(href, '_blank', 'noopener')
      return
    }
    navigate(href, { state })
  }
  return (
    <tr className={styles.row} onClick={onClick}>
      {children}
    </tr>
  )
}

function OpenRow({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  const onClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (!ignored(event)) onOpen()
  }
  return (
    <tr className={styles.row} onClick={onClick}>
      {children}
    </tr>
  )
}

export function TableRow({ target, children }: { target?: RowTarget; children: ReactNode }) {
  if (target?.href) return <HrefRow href={target.href} state={target.state}>{children}</HrefRow>
  if (target?.onOpen) return <OpenRow onOpen={target.onOpen}>{children}</OpenRow>
  return <tr>{children}</tr>
}
