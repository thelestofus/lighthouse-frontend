import { Button } from '../../../components/Button/Button'
import { DocPreview } from '../../../components/Files/DocPreview'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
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
    <Modal open={open} onClose={onClose} title={certificate.evidenceRef} width={640} footer={footer}>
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
    </Modal>
  )
}
