import { Button } from '../../../components/Button/Button'
import { Facts } from '../../../components/Layout/Blocks'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import { Tag } from '../../../components/Tag/Tag'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import type { AuditEntry } from '../../../services/types/training-ops'
import styles from './Audit.module.css'

export function EntryDialog({ entry, open, onClose }: { entry: AuditEntry; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  const eventText = t(entry.event, ...(entry.eventValues ?? []))
  const moment = entry.time ? `${fmt.date(entry.date)} ${entry.time}` : fmt.date(entry.date)
  return (
    <Modal open={open} onClose={onClose} title={eventText} width={600} footer={<Button onClick={onClose}>{t('Close')}</Button>}>
      <div className={styles.tags}>
        <Tag>{t(entry.eventType)}</Tag>
        <Tag>{t(entry.role)}</Tag>
      </div>
      <Facts
        items={[
          { label: t('Actor'), value: t(entry.actor) },
          { label: t('Actor role'), value: t(entry.role) },
          { label: t('Time'), value: moment },
          { label: t('Source file'), value: t(entry.sourceFile) },
          { label: t('Source row'), value: t(entry.sourceRow) },
          ...(entry.sourcePeriod ? [{ label: t('Source period'), value: entry.sourcePeriod }] : []),
        ]}
      />
      <div className={styles.compare}>
        <div className={styles.compareBox}>
          <div className={styles.compareLabel}>{t('Before')}</div>
          <div className={styles.compareText}>{t(entry.before)}</div>
        </div>
        <div className={styles.compareBox}>
          <div className={styles.compareLabel}>{t('After')}</div>
          <div className={styles.compareAfter}>{t(entry.after, ...(entry.afterValues ?? []))}</div>
        </div>
      </div>
      <p className={styles.note}>{t(entry.actorNote ?? 'Recorded with the person who acted.')}</p>
    </Modal>
  )
}

interface ExportDialogProps {
  open: boolean
  total: number
  columns: readonly string[]
  downloaded: boolean
  onDownload: () => void
  onClose: () => void
}

export function ExportDialog({ open, total, columns, downloaded, onDownload, onClose }: ExportDialogProps) {
  const { t } = useI18n()
  const footer = (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button onClick={onDownload}>
        <Icon name="download" size={16} strokeWidth={1.6} />
        {t('Download')}
      </Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t('Export the audit trail as CSV')} width={600} footer={footer}>
      <p className={styles.paragraph}>{t('The export only contains what your role can see. You are signed in as Training, so it holds the entries Training can see.')}</p>
      <div className={styles.summary}>
        <b className={styles.summaryCount}>{t('{0} entries', total)}</b>
        {` ${t('match the current search and filters.')}`}
      </div>
      <div className={styles.columns}>
        {columns.map((name, index) => (
          <span key={name} className={styles.column}>
            <span className={styles.columnIndex}>{index + 1}</span>
            <span className={styles.columnName}>{t(name)}</span>
          </span>
        ))}
      </div>
      {downloaded && <OkMessage>{t('Audit trail CSV downloaded.')}</OkMessage>}
    </Modal>
  )
}
