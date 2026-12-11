import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import type { ModalWidth } from '../../../components/Modal/Modal'
import { useI18n } from '../../../i18n/useI18n'
import type { CsvPreview } from '../../../services/types/training-ops'
import styles from './AcceptanceDetail.module.css'

interface CsvPreviewModalProps {
  preview: CsvPreview
  open: boolean
  width: ModalWidth
  onClose: () => void
  onDownload: () => void
}

export function CsvPreviewModal({ preview, open, width, onClose, onDownload }: CsvPreviewModalProps) {
  const { t } = useI18n()
  const footer = (
    <>
      <Button kind="out" onClick={onDownload}>
        <Icon name="download" size={16} strokeWidth={1.6} />
        {t('Download')}
      </Button>
      <Button onClick={onClose}>{t('Close')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={preview.fileName} width={width} footer={footer}>
      <div className={styles.previewBox}>
        <table className={styles.previewTable}>
          <thead>
            <tr>
              {preview.columns.map((column) => (
                <th key={column} scope="col" className={styles.previewHead}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.rows.map((row) => (
              <tr key={row.join('|')}>
                {row.map((cell, index) => (
                  <td key={preview.columns[index]} className={styles.previewCell}>
                    {t(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.muted}>{t(preview.note)}</p>
    </Modal>
  )
}
