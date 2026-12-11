import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from '../Icon/Icon'
import styles from './BackLink.module.css'

export interface BackLinkProps {
  to: string
  children: ReactNode
}

export function BackLink({ to, children }: BackLinkProps) {
  return (
    <Link to={to} viewTransition className={`quiet ${styles.back}`}>
      <Icon name="chevronLeft" strokeWidth={1.6} />
      {children}
    </Link>
  )
}
