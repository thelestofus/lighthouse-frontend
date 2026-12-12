import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { LearningProblemText } from '../../components/Async/LearningProblemText'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { CellLink } from '../../components/DataTable'
import { Attachment } from '../../components/Files/Attachment'
import { History } from '../../components/Flow/History'
import { Card, Facts, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import type { FactItem } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import type { LearningProblem } from '../../hooks/learningProblem'
import { useCertificationDetail } from '../../hooks/useCertificationDetail'
import { useEvidenceDownload } from '../../hooks/useEvidenceDownload'
import { useI18n } from '../../i18n/useI18n'
import type { Certificate, CertificationDetail as CertificationDetailData } from '../../services/types/employee-records'
import { CertificateFileModal } from './certifications/CertificateFileModal'
import { RenewalModal } from './certifications/RenewalModal'
import type { RenewalStep } from './certifications/RenewalModal'
import { RenewalUploadModal } from './certifications/RenewalUploadModal'
import styles from './CertificationDetail.module.css'

function Block({ title, text }: { title: string; text: string }) {
  return (
    <div className={styles.block}>
      <div className={styles.blockTitle}>{title}</div>
      <div className={styles.blockText}>{text}</div>
    </div>
  )
}

function ComplianceCard({ detail }: { detail: CertificationDetailData }) {
  const { t, fmt } = useI18n()
  const { certificate, warningWindowDays } = detail
  return (
    <Card className={styles.compliance}>
      <Block title={t('Today, while pending')} text={t('It creates no obligation. Pending certificates never do.')} />
      <Block title={t('After Training validates it')} text={t('It becomes an obligation. Because {0} has passed, it would show Non-Compliant.', fmt.date(certificate.expiresOn))} />
      <Block
        title={t('{0}-day window', warningWindowDays)}
        text={t('A validated certificate shows At Risk from {0} days before expiry, which would have been {1}, until the expiry date.', warningWindowDays, fmt.date(detail.warningWindowStartsOn))}
      />
    </Card>
  )
}

function RequestCard({ request }: { request: NonNullable<Certificate['request']> }) {
  const { t } = useI18n()
  const items: FactItem[] = [
    { label: t('Request'), value: <CellLink to={paths.employee.request(request.id)}>{request.id}</CellLink> },
    { label: t('State'), value: <StateBadge state={request.state} label={t(request.stateLabel)} /> },
    { label: t('Stage'), value: request.stage ? t(request.stage) : t('Closed') },
  ]
  return (
    <Card>
      <Facts items={items} />
      <div className={styles.blockText}>{t('Budget approval goes through your manager, Training and Finance. It is separate from the validation of the certificate by Training.')}</div>
    </Card>
  )
}

function RenewalLinks({ detail }: { detail: CertificationDetailData }) {
  const { t } = useI18n()
  return (
    <>
      <div className={styles.blockTitle}>
        {detail.renews ? <CellLink to={paths.employee.certification(detail.renews)}>{t('Renews {0}', detail.renews)}</CellLink> : t('No earlier certificate linked')}
      </div>
      {detail.renewedBy && (
        <div className={styles.blockTitle}>
          <CellLink to={paths.employee.certification(detail.renewedBy)}>{t('Renewed by {0}', detail.renewedBy)}</CellLink>
        </div>
      )}
    </>
  )
}

function ChainCard({ detail, sent, onUpload }: { detail: CertificationDetailData; sent: boolean; onUpload: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <>
      <Card>
        <div className={styles.chain}>
          <RenewalLinks detail={detail} />
          <div className={styles.blockText}>
            {t('This record does not replace another certificate. A renewal you upload is linked here, and this certificate keeps counting until Training validates the renewal.')}
          </div>
          <div>
            <Button kind="out" onClick={onUpload}>
              {t('Upload a renewal')}
            </Button>
          </div>
        </div>
      </Card>
      {sent && (
        <div className={styles.pending}>
          <Card>
            <div className={styles.blockTitle}>{t('Renewal waiting for validation')}</div>
            <div className={styles.blockText}>{t('{0} · sent {1} · replaces {2} once Training validates it', detail.renewalFileName, fmt.date(detail.referenceDate), detail.certificate.id)}</div>
          </Card>
        </div>
      )}
    </>
  )
}

function validatedOnText(certificate: Certificate, t: (text: string) => string, date: (value: string) => string): string | null {
  if (certificate.state !== 'Approved' || certificate.validatedOn === undefined) return null
  return certificate.validatedOn === null ? t('Validated before the application record') : date(certificate.validatedOn)
}

function Details({ detail }: { detail: CertificationDetailData }) {
  const { t, fmt } = useI18n()
  const { certificate } = detail
  const validatedOn = validatedOnText(certificate, t, fmt.date)
  const items: FactItem[] = [
    { label: t('Certificate'), value: certificate.id },
    { label: t('Issuer'), value: certificate.issuer },
    { label: t('Obtained'), value: fmt.date(certificate.obtainedOn) },
    { label: t('Expires'), value: fmt.date(certificate.expiresOn) },
    { label: t('Expiry'), value: certificate.daysSinceExpiry === null ? t('missing') : t('expired {0} days ago', certificate.daysSinceExpiry) },
    { label: t('Role relevant'), value: certificate.roleRelevant ? t('Yes') : t('No') },
    { label: t('Cost'), value: `${fmt.integer(certificate.costEur)} EUR` },
    { label: t('Validation'), value: <StateBadge state={certificate.state} label={t(certificate.validationLabel)} /> },
    ...(validatedOn ? [{ label: t('Validated on'), value: validatedOn }] : []),
  ]
  return (
    <SideCard title={t('Details')}>
      <Facts items={items} />
    </SideCard>
  )
}

interface ContentProps {
  detail: CertificationDetailData
  sent: boolean
  onRenew: () => void
  onView: () => void
  onDownload: () => void
  downloadProblem: LearningProblem | null
}

function Content({ detail, sent, onRenew, onView, onDownload, downloadProblem }: ContentProps) {
  const { t, fmt } = useI18n()
  const { certificate } = detail
  const history = detail.history.map((event) => ({ when: event.date ? fmt.date(event.date) : t('date missing'), who: t(event.actor), what: t(event.what), state: event.state }))
  const main = (
    <>
      <Section title={t('Evidence')}>
        <Attachment name={certificate.evidenceRef} meta={t(detail.evidenceNote)} onView={onView} onDownload={certificate.hasEvidenceFile === false ? undefined : onDownload} />
        {downloadProblem && <LearningProblemText problem={downloadProblem} subject="evidence" />}
      </Section>
      <Section title={t('What it means for compliance')}>
        <ComplianceCard detail={detail} />
      </Section>
      {certificate.request && (
        <Section title={t('Budget request')}>
          <RequestCard request={certificate.request} />
        </Section>
      )}
      <Section title={t('Renewal chain')}>
        <ChainCard detail={detail} sent={sent} onUpload={onRenew} />
      </Section>
      <Section title={t('History')}>
        <History items={history} />
      </Section>
    </>
  )
  return (
    <>
      <BackLink to={paths.employee.certifications}>{t('Certifications')}</BackLink>
      <PageHeader
        title={certificate.name}
        subtitle={`${certificate.id} · ${certificate.issuer}`}
        status={certificate.state}
        statusLabel={t(certificate.validationLabel)}
        actions={<Button onClick={onRenew}>{t('Upload a renewal')}</Button>}
      />
      <TwoColumns main={main} side={<Details detail={detail} />} />
    </>
  )
}

function NotFound() {
  const { t } = useI18n()
  return <EmptyState title={t('Certificate not found')} text={t('None of your certificates has this ID.')} />
}

export default function CertificationDetail() {
  const { t } = useI18n()
  const { certificationId = '' } = useParams()
  const resource = useCertificationDetail(certificationId)
  const [renewOpen, setRenewOpen] = useState(false)
  const [fileOpen, setFileOpen] = useState(false)
  const [step, setStep] = useState<RenewalStep>('pick')
  const detail = resource.data
  const evidence = useEvidenceDownload(() => setFileOpen(true))
  const download = () => {
    if (detail && !evidence.busy) void evidence.download(detail.certificate.id, detail.certificate.evidenceRef)
  }

  return (
    <Page title={t('Lighthouse · Certificate {0}', certificationId)} width="wide">
      <AsyncContent resource={resource} skeleton={<DetailPageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(data) => data === null} empty={<NotFound />}>
        {(data) => data && <Content detail={data} sent={step === 'sent'} onRenew={() => setRenewOpen(true)} onView={() => setFileOpen(true)} onDownload={download} downloadProblem={evidence.problem} />}
      </AsyncContent>
      {detail && (
        <>
          <CertificateFileModal certificate={detail.certificate} owner={detail.owner} open={fileOpen} onClose={() => setFileOpen(false)} />
          {detail.renewalFileName === '' ? (
            <RenewalUploadModal open={renewOpen} certificate={detail.certificate} onClose={() => setRenewOpen(false)} onSent={resource.reload} />
          ) : (
            <RenewalModal
              open={renewOpen}
              step={step}
              certificateId={detail.certificate.id}
              fileName={detail.renewalFileName}
              onClose={() => setRenewOpen(false)}
              onChoose={() => setStep('file')}
              onRemove={() => setStep('pick')}
              onSend={() => setStep('sent')}
            />
          )}
        </>
      )}
    </Page>
  )
}
