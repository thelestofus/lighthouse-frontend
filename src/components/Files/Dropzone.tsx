import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import styles from './Files.module.css'

export interface DropzoneProps {
  text: ReactNode
  hint?: ReactNode
  children: ReactNode
  onDropFiles?: (files: File[]) => void
}

export function Dropzone({ text, hint, children, onDropFiles }: DropzoneProps) {
  const { t } = useI18n()
  return (
    <div
      className={styles.dropzone}
      onDragOver={onDropFiles ? (event) => event.preventDefault() : undefined}
      onDrop={
        onDropFiles
          ? (event) => {
              event.preventDefault()
              const files = Array.from(event.dataTransfer.files)
              if (files.length > 0) onDropFiles(files)
            }
          : undefined
      }
    >
      <Icon name="upload" size={24} strokeWidth={1.5} tone="muted" />
      <div>{text}</div>
      <div className={styles.dropHint}>{hint ?? t('PDF or image, up to 10 MB')}</div>
      {children}
    </div>
  )
}
