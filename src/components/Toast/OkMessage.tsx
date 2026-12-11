import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './OkMessage.module.css'

export interface OkMessageProps {
  children: ReactNode
  tone?: 'blue' | 'red' | 'amber' | 'muted' | 'ink'
}

export function OkMessage({ children, tone = 'blue' }: OkMessageProps) {
  return (
    <div role="status" className={cx(styles.message, styles[tone])}>
      <Icon name="check" />
      <span>{children}</span>
    </div>
  )
}
