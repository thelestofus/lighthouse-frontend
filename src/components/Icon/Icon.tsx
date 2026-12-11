import { cx } from '../../lib/cx'
import { ICONS } from './icons'
import type { IconName } from './icons'
import styles from './Icon.module.css'

export type { IconName }

export type IconTone = 'current' | 'blue' | 'amber' | 'red' | 'muted' | 'ink' | 'disabled' | 'logo'

export interface IconProps {
  name: IconName
  size?: number
  strokeWidth?: number
  tone?: IconTone
  className?: string
}

export function Icon({ name, size = 16, strokeWidth = 1.8, tone = 'current', className }: IconProps) {
  const { viewBox, body } = ICONS[name]
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`0 0 ${viewBox} ${viewBox}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx(styles.icon, tone !== 'current' && styles[tone], className)}
    >
      {body}
    </svg>
  )
}
