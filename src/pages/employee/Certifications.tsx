import { useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button, ButtonLink } from '../../components/Button/Button'
import { Card } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { useCertifications } from '../../hooks/useCertifications'
import { useI18n } from '../../i18n/useI18n'
import type { Certificate, CertificationsData } from '../../services/types/employee-records'
import { AddCertificateModal } from './certifications/AddCertificateModal'
import { CertificateFileModal } from './certifications/CertificateFileModal'
import { CertificationsTable } from './certifications/CertificationsTable'
import styles from './Certifications.module.css'

function isWaitingAfterExpiry(certificate: Certificate): boolean {
  return certificate.state === 'Pending' && certificate.daysSinceExpiry !== null
}

function AttentionCard({ certificate, onUpload }: { certificate: Certificate; onUpload: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Card>
      <div className={styles.attention}>
        <div className={styles.attentionText}>
          <div className={styles.attentionTitle}>{t('{0} expired {1} days ago', certificate.name, certificate.daysSinceExpiry ?? 0)}</div>
          <div className={styles.attentionSub}>
            {t('It expired on {0} and is still waiting for Training to validate it. Upload a renewal and link it to this certificate.', fmt.date(certificate.expiresOn))}
          </div>
        </div>
        <div className={styles.attentionActions}>
          <ButtonLink to={paths.employee.certification(certificate.id)} kind="out" size="sm">
            {t('Open certificate')}
          </ButtonLink>
          <Button kind="out" size="sm" onClick={onUpload}>
            {t('Upload a renewal')}
          </Button>
        </div>
      </div>
    </Card>
  )
}

function CertificationsContent({ data, onRegistered }: { data: CertificationsData; onRegistered: () => void }) {
  const { t } = useI18n()
  const [adding, setAdding] = useState(false)
  const [viewing, setViewing] = useState<Certificate | null>(null)
  const [fileOpen, setFileOpen] = useState(false)
  const attention = data.certificates.find(isWaitingAfterExpiry)
  const waiting = data.certificates.filter((certificate) => certificate.state === 'Pending').length
  const summary = data.certificates.length === 1 && waiting === 1 ? t('1 certificate, waiting for Training to validate it.') : t('Certificates: {0} in total, {1} waiting for validation.', data.certificates.length, waiting)
  const shownFile = viewing ?? data.certificates[0]

  const viewFile = (certificate: Certificate) => {
    setViewing(certificate)
    setFileOpen(true)
  }

  return (
    <>
      <PageHeader
        title={t('Certifications')}
        subtitle={summary}
        actions={<Button onClick={() => setAdding(true)}>{t('Add a certificate')}</Button>}
      />
      {attention && (
        <Section title={t('Needs your attention')}>
          <AttentionCard certificate={attention} onUpload={() => setAdding(true)} />
        </Section>
      )}
      <Section title={t('Your certificates')}>
        <CertificationsTable certificates={data.certificates} onViewFile={viewFile} />
      </Section>
      <AddCertificateModal open={adding} onClose={() => setAdding(false)} preset={data.renewalPreset} certificates={data.certificates} onRegistered={onRegistered} />
      {shownFile && <CertificateFileModal certificate={shownFile} owner={data.owner} open={fileOpen} onClose={() => setFileOpen(false)} />}
    </>
  )
}

export default function Certifications() {
  const { t } = useI18n()
  const certifications = useCertifications()
  return (
    <Page title={t('Lighthouse · Certifications')} width="wide">
      <AsyncContent resource={certifications} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <CertificationsContent data={data} onRegistered={certifications.reload} />}
      </AsyncContent>
    </Page>
  )
}
