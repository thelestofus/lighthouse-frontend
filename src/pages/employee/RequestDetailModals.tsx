import type { ReactNode } from 'react'
import { Button } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { Modal } from '../../components/Modal/Modal'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { AttachmentPreset, RequestDetail } from '../../services/types/employee-records'
import styles from './RequestDetail.module.css'

export type UploadStep = 'pick' | 'file' | 'done'

export function MiniLines({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return (
    <div>
      {items.map(([label, value]) => (
        <div key={label} className={styles.miniRow}>
          <span className={styles.miniLabel}>{label}</span>
          <span className={styles.miniValue}>{value}</span>
        </div>
      ))}
    </div>
  )
}

function Dropzone({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className={styles.dropzone}>
      <Icon name="upload" size={24} strokeWidth={1.5} />
      <div>{t('Drop the file here')}</div>
      <div className={styles.dropHint}>{t('PDF or image, up to 10 MB')}</div>
      {children}
    </div>
  )
}

export interface CancelModalProps {
  detail: RequestDetail
  open: boolean
  cancelled: boolean
  onClose: () => void
  onConfirm: () => void
}

export function CancelModal({ detail, open, cancelled, onClose, onConfirm }: CancelModalProps) {
  const { t } = useI18n()
  const { request } = detail
  const footer = cancelled ? (
    <Button onClick={onClose}>{t('Close')}</Button>
  ) : (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Keep request')}
      </Button>
      <Button kind="danger" onClick={onConfirm}>
        {t('Yes, cancel request')}
      </Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t('Cancel request {0}?', request.id)} width={520} footer={footer}>
      {cancelled ? (
        <OkMessage>{t('Request {0} cancelled. Nobody has to decide on it anymore.', request.id)}</OkMessage>
      ) : (
        <p className={styles.askText}>{t('{0} and Training will stop seeing {1}. You can send a new request later.', request.manager, request.id)}</p>
      )}
    </Modal>
  )
}

export interface AttachmentModalProps {
  detail: RequestDetail
  preset: AttachmentPreset
  open: boolean
  step: UploadStep
  onClose: () => void
  onChoose: () => void
  onRemove: () => void
  onUpload: () => void
}

export function AttachmentModal({ detail, preset: attachmentPreset, open, step, onClose, onChoose, onRemove, onUpload }: AttachmentModalProps) {
  const { t } = useI18n()
  const { request } = detail
  const footer =
    step === 'done' ? (
      <Button onClick={onClose}>{t('Close')}</Button>
    ) : (
      <>
        <Button kind="out" onClick={onClose}>
          {t('Cancel')}
        </Button>
        {step === 'file' && <Button onClick={onUpload}>{t('Upload')}</Button>}
      </>
    )
  return (
    <Modal open={open} onClose={onClose} title={t('Add attachment')} width={520} footer={footer}>
      {step === 'pick' && (
        <Dropzone>
          <Button kind="out" onClick={onChoose}>
            {t('Choose a file')}
          </Button>
        </Dropzone>
      )}
      {step === 'file' && (
        <div className={styles.stack}>
          <div className={styles.fileRow}>
            <span className={styles.pdf}>PDF</span>
            <div className={styles.fileName}>{attachmentPreset.fileName}</div>
            <Button kind="ghost" size="sm" onClick={onRemove}>
              {t('Remove')}
            </Button>
          </div>
          <div className={styles.note}>{t('Training and {0} will see it on this request.', request.manager)}</div>
        </div>
      )}
      {step === 'done' && <OkMessage>{t('Attachment added to {0}.', request.id)}</OkMessage>}
    </Modal>
  )
}

export function ViewAttachmentModal({ detail, preset: attachmentPreset, open, onClose }: { detail: RequestDetail; preset: AttachmentPreset; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  const { request } = detail
  const footer = (
    <>
      <Button kind="out">
        <Icon name="download" strokeWidth={1.6} />
        {t('Download')}
      </Button>
      <Button onClick={onClose}>{t('Close')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={attachmentPreset.fileName} width={640} footer={footer}>
      <div className={styles.stage}>
        <div className={styles.paper}>
          <div className={styles.paperKind}>{t('Justification')}</div>
          <div className={styles.paperTitle}>{subjectText(request.course, request.certification, t)}</div>
          <div className={styles.paperMuted}>{t('Request {0} from {1}', request.id, detail.employee)}</div>
          <div className={styles.paperLines}>
            <MiniLines items={[[t('Cost'), `${fmt.integer(request.costEur)} EUR`], [t('Sent'), fmt.date(request.sentOn)]]} />
          </div>
        </div>
      </div>
    </Modal>
  )
}
