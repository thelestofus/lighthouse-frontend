import { Button } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { DocPreview } from '../../components/Files/DocPreview'
import { Modal } from '../../components/Modal/Modal'
import { useI18n } from '../../i18n/useI18n'
import type { EvidenceDocument } from '../../services/types/manager'
import styles from './EvidenceModal.module.css'

export interface EvidenceModalProps {
  document: EvidenceDocument | null
  intro?: string
  note?: string | null
  onDownload: (fileName: string) => void
  onClose: () => void
}

function Preview({ document }: { document: EvidenceDocument }) {
  const { t, fmt } = useI18n()
  if (document.kind === 'quote') {
    return (
      <DocPreview
        kind={t('Quote')}
        title={document.title}
        middle={t('requested by')}
        person={document.requestedBy}
        lines={[
          [t('Reference'), document.reference],
          [t('Provider'), document.provider],
          [t('Amount'), fmt.money(document.amount.amount, document.amount.currency)],
          [t('Date'), fmt.date(document.date)],
        ]}
      />
    )
  }
  return (
    <DocPreview
      kind={t('Certificate')}
      title={document.title}
      person={document.awardedTo}
      lines={[
        [t('Issuer'), document.issuer],
        [t('Obtained'), fmt.date(document.obtained)],
        [t('Expires'), fmt.date(document.expires)],
        [t('Reference'), document.reference],
      ]}
    />
  )
}

function Note({ document, note }: { document: EvidenceDocument; note?: string | null }) {
  const { t, fmt } = useI18n()
  if (note === null) return null
  if (note) return <p className={styles.note}>{note}</p>
  if (document.kind === 'quote') return <p className={styles.note}>{t('Attached by {0} to {1} on {2}.', document.requestedBy, document.reference, fmt.date(document.date))}</p>
  return <p className={styles.note}>{t('{0} is pending validation by Training. Evidence reference {1}.', document.reference, document.evidenceRef)}</p>
}

export function EvidenceModal({ document, intro, note, onDownload, onClose }: EvidenceModalProps) {
  const { t } = useI18n()
  return (
    <Modal
      open={document !== null}
      onClose={onClose}
      title={document?.fileName ?? ''}
      width={640}
      footer={
        <>
          <Button kind="out" onClick={() => document && onDownload(document.fileName)}>
            <Icon name="download" strokeWidth={1.6} />
            {t('Download')}
          </Button>
          <Button onClick={onClose}>{t('Close')}</Button>
        </>
      }
    >
      {document && (
        <>
          {intro && <p className={styles.intro}>{intro}</p>}
          <Preview document={document} />
          <Note document={document} note={note} />
        </>
      )}
    </Modal>
  )
}
