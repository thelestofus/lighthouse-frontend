import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { StateBadge } from '../StateBadge/StateBadge'
import type { StateKey } from '../StateBadge/StateBadge'
import styles from './Layout.module.css'

export interface PageHeaderProps {
  title: ReactNode
  subtitle?: ReactNode
  status?: StateKey
  statusLabel?: ReactNode
  actions?: ReactNode
  centerActions?: boolean
}

export function PageHeader({ title, subtitle, status, statusLabel, actions, centerActions = false }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.headerMain}>
        {status && (
          <div className={styles.headerStatus}>
            <StateBadge state={status} label={statusLabel} />
          </div>
        )}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={cx(styles.actions, centerActions && styles.actionsCentered)}>{actions}</div>}
    </div>
  )
}
