import type { ReactNode } from 'react'
import { Icon } from '../../../components/Icon/Icon'
import type { IconName, IconTone } from '../../../components/Icon/Icon'
import styles from './NoteBox.module.css'

export interface NoteBoxProps {
  icon: IconName
  tone: IconTone
  children: ReactNode
}

export function NoteBox({ icon, tone, children }: NoteBoxProps) {
  return (
    <div className={styles.box}>
      <Icon name={icon} size={18} strokeWidth={1.6} tone={tone} />
      <div>{children}</div>
    </div>
  )
}
