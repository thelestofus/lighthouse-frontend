import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import styles from './Files.module.css'

export interface DropzoneProps {
  text: ReactNode
  children: ReactNode
}

export function Dropzone({ text, children }: DropzoneProps) {
  const { t } = useI18n()
  return (
    <div className={styles.dropzone}>
      <Icon name="upload" size={24} strokeWidth={1.5} tone="muted" />
      <div>{text}</div>
      <div className={styles.dropHint}>{t('PDF or image, up to 10 MB')}</div>
      {children}
    </div>
  )
}
