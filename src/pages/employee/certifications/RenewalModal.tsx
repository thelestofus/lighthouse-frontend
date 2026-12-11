import { Button } from '../../../components/Button/Button'
import { Dropzone } from '../../../components/Files/Dropzone'
import { FileRow } from '../../../components/Files/FileRow'
import { Modal } from '../../../components/Modal/Modal'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import styles from './RenewalModal.module.css'

export type RenewalStep = 'pick' | 'file' | 'sent'

export interface RenewalModalProps {
  open: boolean
  step: RenewalStep
  certificateId: string
  fileName: string
  onClose: () => void
  onChoose: () => void
  onRemove: () => void
  onSend: () => void
}

export function RenewalModal({ open, step, certificateId, fileName, onClose, onChoose, onRemove, onSend }: RenewalModalProps) {
  const { t } = useI18n()
  const cancel = (
    <Button kind="out" onClick={onClose}>
      {t('Cancel')}
    </Button>
  )
  const footers = {
    pick: cancel,
    file: (
      <>
        {cancel}
        <Button onClick={onSend}>{t('Send renewal')}</Button>
      </>
    ),
    sent: <Button onClick={onClose}>{t('Close')}</Button>,
  }
  return (
    <Modal open={open} onClose={onClose} title={t('Upload a renewal')} width={520} footer={footers[step]}>
      {step === 'pick' && (
        <Dropzone text={t('Drop the renewal here')}>
          <Button kind="out" onClick={onChoose}>
            {t('Choose a file')}
          </Button>
        </Dropzone>
      )}
      {step === 'file' && (
        <div className={styles.stack}>
          <FileRow name={fileName} onRemove={onRemove} />
          <div className={styles.link}>{t('It will be linked to {0}. {1} keeps counting until Training validates the renewal.', certificateId, certificateId)}</div>
        </div>
      )}
      {step === 'sent' && <OkMessage>{t('Renewal sent to Training for validation, linked to {0}.', certificateId)}</OkMessage>}
    </Modal>
  )
}
