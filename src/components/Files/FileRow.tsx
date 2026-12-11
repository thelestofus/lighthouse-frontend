import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import styles from './Files.module.css'

export interface FileRowProps {
  name: string
  onRemove: () => void
}

export function FileRow({ name, onRemove }: FileRowProps) {
  const { t } = useI18n()
  return (
    <div className={styles.fileRow}>
      <span className={styles.filePdf}>PDF</span>
      <div className={styles.fileName}>{name}</div>
      <Button kind="ghost" size="sm" onClick={onRemove}>
        {t('Remove')}
      </Button>
    </div>
  )
}
