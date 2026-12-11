import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './Tag.module.css'

export type TagTone = 'neutral' | 'ai' | 'warn'

export interface TagProps {
  tone?: TagTone
  children: ReactNode
}

export function Tag({ tone = 'neutral', children }: TagProps) {
  return (
    <span className={cx(styles.tag, styles[tone])}>
      {tone === 'ai' && <Icon name="spark" size={14} strokeWidth={1.5} />}
      {children}
    </span>
  )
}
