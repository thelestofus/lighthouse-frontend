import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import styles from './Files.module.css'

export interface DropzoneProps {
  text: ReactNode
  children: ReactNode
  onDropFile?: (file: File) => void
}

export function Dropzone({ text, children, onDropFile }: DropzoneProps) {
  const { t } = useI18n()
  return (
    <div
      className={styles.dropzone}
      onDragOver={onDropFile ? (event) => event.preventDefault() : undefined}
      onDrop={
        onDropFile
          ? (event) => {
              event.preventDefault()
              const file = event.dataTransfer.files[0]
              if (file) onDropFile(file)
            }
          : undefined
      }
    >
      <Icon name="upload" size={24} strokeWidth={1.5} tone="muted" />
      <div>{text}</div>
      <div className={styles.dropHint}>{t('PDF or image, up to 10 MB')}</div>
      {children}
    </div>
  )
}
