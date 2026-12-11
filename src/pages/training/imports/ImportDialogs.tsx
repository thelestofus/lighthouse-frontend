import { Button } from '../../../components/Button/Button'
import { Facts } from '../../../components/Layout/Blocks'
import { Modal } from '../../../components/Modal/Modal'
import { Tag } from '../../../components/Tag/Tag'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import { createFormatter } from '../../../lib/format'
import type { ImportDiagnostic, ImportFile } from '../../../services/types/training-ops'
import styles from './Imports.module.css'

const ENGLISH = createFormatter('en')

interface FileDialogProps {
  file: ImportFile
  open: boolean
  onClose: () => void
  onShowUnresolved: () => void
}

export function FileDialog({ file, open, onClose, onShowUnresolved }: FileDialogProps) {
  const { t, fmt } = useI18n()
  const footer = (
    <>
      {file.unmatched > 0 && (
        <Button kind="out" onClick={onShowUnresolved}>
          {t('See the unresolved rows')}
        </Button>
      )}
      <Button onClick={onClose}>{t('Close')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t(file.title)} footer={footer}>
      <div className={styles.tags}>
        <Tag>{t(file.dataset)}</Tag>
        {file.unmatched > 0 && <Tag tone="warn">{t('{0} unmatched rows', file.unmatched)}</Tag>}
      </div>
      <Facts
        items={[
          { label: t('Source file'), value: file.fileName },
          { label: t('Rows read'), value: ENGLISH.integer(file.rowsRead) },
          { label: t('Accepted'), value: ENGLISH.integer(file.accepted) },
          { label: t('Unmatched'), value: file.unmatched },
          { label: t('Second import'), value: t('{0} new, {1} skipped', file.secondImport.added, fmt.integer(file.secondImport.skipped)) },
        ]}
      />
      <p className={styles.mutedParagraph}>{t('Importing the same file again adds nothing: every row is recognised and skipped.')}</p>
    </Modal>
  )
}

function Detail({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <div className={styles.detailLabel}>{label}</div>
      <div>{children}</div>
    </div>
  )
}

export function DiagnosticDialog({ item, open, onClose }: { item: ImportDiagnostic; open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Modal open={open} onClose={onClose} title={t(item.type)} width={580} footer={<Button onClick={onClose}>{t('Close')}</Button>}>
      <div className={styles.tags}>
        <Tag tone="warn">{t(item.outcome)}</Tag>
      </div>
      <Facts
        items={[
          { label: t('File'), value: t(item.file) },
          { label: t('Row'), value: item.row ?? t('missing') },
          { label: t('Raw value'), value: t(item.raw) },
        ]}
      />
      <Detail label={t('Rule applied')}>{t(item.rule)}</Detail>
      <Detail label={t('What happens next')}>{t(item.next)}</Detail>
    </Modal>
  )
}

interface UploadDialogProps {
  open: boolean
  hints: readonly string[]
  finished: boolean
  onStart: () => void
  onClose: () => void
}

export function UploadDialog({ open, hints, finished, onStart, onClose }: UploadDialogProps) {
  const { t } = useI18n()
  const footer = finished ? (
    <Button onClick={onClose}>{t('Close')}</Button>
  ) : (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button onClick={onStart}>{t('Start import')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t('Import files')} footer={footer}>
      {finished ? (
        <div className={styles.result}>
          <OkMessage>{t('Import finished')}</OkMessage>
          <p className={styles.mutedParagraph}>{t('Nothing new was added: every row was already imported. See Diagnostics for rows that need a look.')}</p>
        </div>
      ) : (
        <>
          <div>
            <label htmlFor="impfiles" className={styles.fileLabel}>
              {t('Files to import')}
            </label>
            <input id="impfiles" type="file" multiple accept=".csv,.xlsx" className={styles.fileInput} />
            <div className={styles.detailLabel}>{t('CSV or XLSX. Each file is recognised by its columns.')}</div>
          </div>
          <ul className={styles.hints}>
            {hints.map((hint) => (
              <li key={hint}>{t(hint)}</li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}
