import { useRef, useState } from 'react'
import { LearningProblemText } from '../../../components/Async/LearningProblemText'
import { Button } from '../../../components/Button/Button'
import { FileRow } from '../../../components/Files/FileRow'
import { DateField } from '../../../components/Form/DateField'
import { Modal } from '../../../components/Modal/Modal'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useLearningAction } from '../../../hooks/useLearningAction'
import { useI18n } from '../../../i18n/useI18n'
import { draftErrors } from '../../../lib/certificateDraft'
import { toIsoDate } from '../../../lib/dayMonthYear'
import { evidenceFileProblem } from '../../../lib/evidenceFile'
import type { EvidenceFileProblem } from '../../../lib/evidenceFile'
import { registerCertification } from '../../../services/certifications'
import type { Certificate } from '../../../services/types/employee-records'
import { EvidenceUpload } from './EvidenceUpload'
import styles from './RenewalModal.module.css'

export interface RenewalUploadModalProps {
  open: boolean
  certificate: Certificate
  onClose: () => void
  onSent: () => void
}

export function RenewalUploadModal({ open, certificate, onClose, onSent }: RenewalUploadModalProps) {
  const { t } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [fileProblem, setFileProblem] = useState<EvidenceFileProblem | null>(null)
  const [obtained, setObtained] = useState('')
  const [expires, setExpires] = useState('')
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const attempt = useRef(crypto.randomUUID())
  const errors = draftErrors({ name: certificate.name, issuer: certificate.issuer, obtained, expires, renews: certificate.id })
  const sending = useLearningAction((evidence: File) =>
    registerCertification(
      {
        name: certificate.name,
        issuer: certificate.issuer,
        obtainedDate: toIsoDate(obtained),
        expirationDate: toIsoDate(expires),
        roleRelevant: certificate.roleRelevant,
        renewsCertificationId: certificate.id,
        paid: false,
        costEur: null,
        justification: null,
      },
      evidence,
      attempt.current,
    ),
  )

  const choose = (chosen: File) => {
    const problem = evidenceFileProblem(chosen)
    setFileProblem(problem)
    if (!problem) setFile(chosen)
  }
  const remove = () => {
    setFile(null)
    sending.reset()
  }
  const send = async () => {
    setTried(true)
    if (!file || errors.obtained || errors.expires) return
    if (await sending.submit(file)) {
      attempt.current = crypto.randomUUID()
      setSent(true)
    }
  }
  const close = () => {
    if (sent) onSent()
    onClose()
    setFile(null)
    setFileProblem(null)
    setObtained('')
    setExpires('')
    setTried(false)
    setSent(false)
    sending.reset()
  }

  const cancel = (
    <Button kind="out" onClick={close}>
      {t('Cancel')}
    </Button>
  )
  const footer = sent ? (
    <Button onClick={close}>{t('Close')}</Button>
  ) : (
    <>
      {cancel}
      {file && (
        <Button busy={sending.busy} onClick={send}>
          {t('Send renewal')}
        </Button>
      )}
    </>
  )

  return (
    <Modal open={open} onClose={close} title={t('Upload a renewal')} width={520} footer={footer}>
      {sent && <OkMessage>{t('Renewal sent to Training for validation, linked to {0}.', certificate.id)}</OkMessage>}
      {!sent && !file && <EvidenceUpload dropText={t('Drop the renewal here')} onFile={choose} fileProblem={fileProblem} />}
      {!sent && file && (
        <div className={styles.stack}>
          <FileRow name={file.name} onRemove={remove} />
          <DateField label={t('Obtained')} value={obtained} onChange={setObtained} error={tried && errors.obtained ? t('Choose the date you obtained it.') : undefined} />
          <DateField
            label={t('Expires')}
            value={expires}
            min={toIsoDate(obtained) || undefined}
            onChange={setExpires}
            error={tried && errors.expires ? t('Choose an expiry date after the obtained date.') : undefined}
          />
          <div className={styles.link}>{t('It will be linked to {0}. {1} keeps counting until Training validates the renewal.', certificate.id, certificate.id)}</div>
          {sending.problem && <LearningProblemText problem={sending.problem} subject="certificate" />}
        </div>
      )}
    </Modal>
  )
}
