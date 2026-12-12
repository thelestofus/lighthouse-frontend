import { LearningProblemText } from '../../../components/Async/LearningProblemText'
import { Button } from '../../../components/Button/Button'
import { DocPreview } from '../../../components/Files/DocPreview'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import { useEvidenceDownload } from '../../../hooks/useEvidenceDownload'
import { useI18n } from '../../../i18n/useI18n'
import type { Certificate } from '../../../services/types/employee-records'

export interface CertificateFileModalProps {
  certificate: Certificate
  owner: string
  open: boolean
  onClose: () => void
}

export function CertificateFileModal({ certificate, owner, open, onClose }: CertificateFileModalProps) {
  const { t, fmt } = useI18n()
  const evidence = useEvidenceDownload(() => undefined)
  const close = () => {
    evidence.reset()
    onClose()
  }
  const footer = (
    <>
      <Button kind="out" busy={evidence.busy} onClick={() => void evidence.download(certificate.id, certificate.evidenceRef)}>
        <Icon name="download" strokeWidth={1.6} />
        {t('Download')}
      </Button>
      <Button onClick={close}>{t('Close')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={close} title={certificate.evidenceRef} width={640} footer={footer}>
      <DocPreview
        kind={t('Certificate')}
        title={certificate.name}
        person={owner}
        lines={[
          [t('Issuer'), certificate.issuer],
          [t('Obtained'), fmt.date(certificate.obtainedOn)],
          [t('Expires'), fmt.date(certificate.expiresOn)],
        ]}
      />
      {evidence.problem && <LearningProblemText problem={evidence.problem} subject="evidence" />}
    </Modal>
  )
}
