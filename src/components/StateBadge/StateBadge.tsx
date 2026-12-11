import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import type { IconName } from '../Icon/Icon'
import styles from './StateBadge.module.css'

export type StateTone = 'blue' | 'amber' | 'red' | 'muted' | 'ink'

export const STATES = {
  Compliant: ['blue', 'check'],
  'At Risk': ['amber', 'clock'],
  'Non-Compliant': ['red', 'bang'],
  Unresolved: ['muted', 'question'],
  'Not Applicable': ['muted', 'dash'],
  Completed: ['blue', 'check'],
  'Not Completed': ['red', 'cross'],
  'In Progress': ['ink', 'half'],
  'Not Started': ['muted', 'circle'],
  Pending: ['amber', 'dots'],
  Approved: ['blue', 'check'],
  Rejected: ['red', 'cross'],
  Active: ['blue', 'check'],
  Inactive: ['muted', 'dash'],
  Unknown: ['muted', 'question'],
  Added: ['blue', 'plus'],
  Removed: ['red', 'dash'],
  Modified: ['ink', 'modified'],
  Passed: ['blue', 'check'],
  Failed: ['red', 'cross'],
  'Not executed': ['muted', 'circle'],
} as const satisfies Record<string, readonly [StateTone, IconName]>

export type StateKey = keyof typeof STATES

export function isStateKey(value: string): value is StateKey {
  return value in STATES
}

export interface StateBadgeProps {
  state: StateKey
  label?: ReactNode
}

export function StateBadge({ state, label }: StateBadgeProps) {
  const { t } = useI18n()
  const [tone, icon] = STATES[state]
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      <Icon name={icon} />
      {label ?? t(state)}
    </span>
  )
}
