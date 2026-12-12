import { Link } from 'react-router'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './Button.module.css'

export type ButtonKind = 'main' | 'out' | 'pill' | 'ghost' | 'danger'
export type ButtonSize = 'md' | 'sm'

interface Common {
  kind?: ButtonKind
  size?: ButtonSize
  full?: boolean
  children: ReactNode
  className?: string
}

export function buttonClass({ kind = 'main', size = 'md', full = false, className }: Omit<Common, 'children'>): string {
  const shape = kind === 'pill' ? styles.pill : styles[size]
  const tone = kind === 'pill' ? styles.pillKind : styles[kind]
  return cx(styles.button, shape, tone, full && styles.full, kind === 'main' ? 'main' : 'quiet', className)
}

export interface ButtonProps extends Common, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> {
  busy?: boolean
}

export function Button({ kind, size, full, className, children, busy = false, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(buttonClass({ kind, size, full, className }), busy && styles.busy)}
    >
      {busy ? (
        <>
          <span className={styles.busyLabel}>{children}</span>
          <span className={styles.spinner} aria-hidden="true" />
        </>
      ) : (
        children
      )}
    </button>
  )
}

export interface ButtonLinkProps extends Common {
  to: string
  state?: unknown
  ariaLabel?: string
  onClick?: () => void
  viewTransition?: boolean
}

export function ButtonLink({ kind, size, full, className, children, to, state, ariaLabel, onClick, viewTransition }: ButtonLinkProps) {
  return (
    <Link to={to} state={state} aria-label={ariaLabel} onClick={onClick} viewTransition={viewTransition} className={buttonClass({ kind, size, full, className })}>
      {children}
    </Link>
  )
}
