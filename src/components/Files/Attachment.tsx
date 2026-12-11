import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import styles from './Files.module.css'

export interface AttachmentProps {
  name: ReactNode
  meta: ReactNode
  onView: () => void
  onDownload?: () => void
  kind?: 'pdf' | 'csv' | 'file'
}

export function Attachment({ name, meta, onView, onDownload, kind = 'pdf' }: AttachmentProps) {
  const { t } = useI18n()
  return (
    <div className={styles.attachment}>
      <span className={kind === 'pdf' ? styles.pdf : `${styles.pdf} ${styles.csv}`}>{kind === 'file' ? <Icon name="file" size={20} strokeWidth={1.5} /> : kind === 'csv' ? 'CSV' : 'PDF'}</span>
      <div className={styles.attachmentText}>
        <div className={styles.attachmentName}>{name}</div>
        <div className={styles.meta}>{meta}</div>
      </div>
      <div className={styles.actions}>
        <Button kind="out" size="sm" onClick={onView}>
          <Icon name="eye" strokeWidth={1.6} />
          {t('View')}
        </Button>
        {onDownload && (
          <Button kind="out" size="sm" onClick={onDownload}>
            <Icon name="download" strokeWidth={1.6} />
            {t('Download')}
          </Button>
        )}
      </div>
    </div>
  )
}
