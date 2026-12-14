import { useState } from 'react'
import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button, ButtonLink } from '../../components/Button/Button'
import { CellLink, StaticTable } from '../../components/DataTable'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Attachment } from '../../components/Files/Attachment'
import { DocPreview } from '../../components/Files/DocPreview'
import { History } from '../../components/Flow/History'
import type { HistoryItem } from '../../components/Flow/History'
import { TextArea } from '../../components/Form/TextArea'
import { Icon } from '../../components/Icon/Icon'
import { Facts, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Modal } from '../../components/Modal/Modal'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton, SkeletonBar } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Tag } from '../../components/Tag/Tag'
import { useCertificationDecision } from '../../hooks/useCertificationDecision'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useReviewer } from '../../hooks/useReviewer'
import { useCertificationReview } from '../../hooks/useCertificationReview'
import { useDocumentChecks } from '../../hooks/useDocumentChecks'
import { useDocumentDownload } from '../../hooks/useDocumentDownload'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import type { CertificationReview as Review, CompliancePhase } from '../../services/types/training-admin'
import { DecisionProblemText } from './DecisionProblemText'
import styles from './CertificationReview.module.css'

type Decision = '' | 'val' | 'rej'
type ModalKind = 'view' | 'val' | 'rej' | null
type Translate = ReturnType<typeof useI18n>['t']

interface DecisionEvent {
  state: 'Approved' | 'Rejected'
  what: string
}

const PHASE_LABELS = { Compliant: 'Before the window', 'At Risk': '60-day window, expiry day included', 'Non-Compliant': 'After expiry' } as const
const PHASE_BORDER = { Compliant: styles.phaseBlue, 'At Risk': styles.phaseAmber, 'Non-Compliant': styles.phaseRed } as const

function Phase({ phase, now, review }: { phase: CompliancePhase; now: boolean; review: Review }) {
  const { t, fmt } = useI18n()
  const dates = phase.to === null ? t('From {0}', fmt.date(phase.from ?? '')) : `${fmt.date(phase.from ?? '')} – ${fmt.date(phase.to)}`
  return (
    <div className={cx(styles.phase, now && styles.phaseNow, now && PHASE_BORDER[phase.state])}>
      <StateBadge state={phase.state} />
      <div className={styles.dates}>{dates}</div>
      <div className={styles.sub}>{t(PHASE_LABELS[phase.state])}</div>
      {now && <span className={styles.today}>{t('Today, {0}', fmt.date(review.referenceDate))}</span>}
    </div>
  )
}

function Lead({ review, decision, relOn }: { review: Review; decision: Decision; relOn: boolean }) {
  const { t, fmt } = useI18n()
  const { certificate } = review
  const badge = <StateBadge state={certificate.effect} />
  const expired = fmt.date(certificate.expires)
  if (decision === 'rej') return <p className={styles.lead}>{t('Rejected. It never counts in compliance.')}</p>
  if (decision === 'val' && !relOn) return <p className={styles.lead}>{t('Validated as not role relevant, so it does not count in compliance.')}</p>
  if (certificate.effect !== 'Non-Compliant') return null
  if (decision === 'val')
    return (
      <p className={styles.lead}>
        {`${t('Counts since {0} as', fmt.date(review.referenceDate))} `}
        {badge}
        {t('. It expired on {0}.', expired)}
      </p>
    )
  return (
    <p className={styles.lead}>
      {`${t('Not counted yet. Validating makes it count from today as')} `}
      {badge}
      {t(', because it expired on {0}.', expired)}
    </p>
  )
}

function overdueText(review: Review, t: Translate, date: (iso: string) => string): string | null {
  const overdue = review.impact?.overdueTrainings ?? []
  const [first, second] = overdue
  if (!first || !second || overdue.length !== 2) return null
  return t(
    '{0} is already Non-Compliant because of {1} overdue training obligations: {2} (due {3}) and {4} (due {5}).',
    review.certificate.person,
    overdue.length,
    first.title,
    date(first.due),
    second.title,
    date(second.due),
  )
}

function Effect({ review, decision }: { review: Review; decision: Decision }) {
  const { t, fmt } = useI18n()
  const { impact, certificate } = review
  if (!impact) return null
  const rate = fmt.percent(impact.obligationRatePercent)
  return (
    <div className={styles.stack8}>
      <div className={styles.effectTitle}>{decision ? t('Effect of the validation') : t('Effect of validating')}</div>
      <Facts
        items={[
          { label: t('Certification obligations'), value: t('1 new, {0}', t(certificate.effect)) },
          { label: certificate.person, value: <StateBadge state="Non-Compliant" label={t('Stays Non-Compliant')} /> },
          { label: t('Obligation rate'), value: t('{0}, unchanged ({1} of {2})', rate, fmt.integer(impact.obligationsCompliant), fmt.integer(impact.obligationsTotalAfter)) },
          { label: t('Employee rate'), value: t('{0}, unchanged', fmt.percent(impact.employeeRatePercent)) },
        ]}
      />
      <div className={styles.sub}>{overdueText(review, t, fmt.date)}</div>
    </div>
  )
}

function ComparisonSection({ review }: { review: Review }) {
  const { t, fmt } = useI18n()
  const { certificate } = review
  const { loading, checks } = useDocumentChecks(review)
  const tag = <Tag tone="ai">{t('Read by AI, to check')}</Tag>
  if (loading)
    return (
      <Section title={t('Registered details and the document')} actions={tag}>
        <Skeleton>
          <div className={styles.stack10}>
            <SkeletonBar width={100} />
            <SkeletonBar width={80} />
            <SkeletonBar width={60} />
          </div>
        </Skeleton>
      </Section>
    )
  if (!checks) return null
  const matched = checks.filter((check) => check.matches).length
  const labels = { Name: t('Name'), Issuer: t('Issuer'), Person: t('Person'), Obtained: t('Obtained'), Expires: t('Expires') }
  const shown = (field: string, value: string) => (field === 'Obtained' || field === 'Expires' ? fmt.date(value) : value)
  const rows: ReactNode[][] = checks.map((check) => [
    labels[check.field],
    shown(check.field, check.registered),
    check.onDocument === '' ? <span className={styles.muted}>{t('Not on the document')}</span> : shown(check.field, check.onDocument),
    check.matches ? <StateBadge state="Passed" label={t('Match')} /> : <StateBadge state="Failed" label={check.onDocument === '' ? t('Not found') : t('Failed')} />,
  ])
  rows.push([t('Role relevant'), t(certificate.roleRelevant ? 'Yes' : 'No'), <span className={styles.muted}>{t('Not on the document')}</span>, <span className={styles.muted}>{t('Training decides')}</span>])
  return (
    <Section title={t('Registered details and the document')} actions={tag}>
      <div className={styles.stack10}>
        <StaticTable
          minWidth={600}
          columns={[
            { label: t('Field'), width: 18 },
            { label: t('Registered'), width: 30 },
            { label: t('On the document'), width: 30 },
            { label: t('Check'), width: 22 },
          ]}
          rows={rows}
        />
        <div className={styles.sub}>
          {matched === checks.length
            ? t('All {0} fields on the document match the registration. Role relevance is a Training decision when validating.', checks.length)
            : t('{0} of {1} fields on the document match the registration. Check the others before validating. Role relevance is a Training decision when validating.', matched, checks.length)}
        </div>
      </div>
    </Section>
  )
}

function RenewalSection({ review }: { review: Review }) {
  const { t } = useI18n()
  if (review.earlierCertificates !== 0) return null
  const { person, id } = review.certificate
  return (
    <Section title={t('Renewal chain')}>
      <div className={styles.stack12}>
        <p className={styles.paragraph}>{t('Not a renewal. {0} is not linked to an earlier certificate, and {1} has no other certificate in Lighthouse.', id, person)}</p>
        <div className={styles.soft}>
          <div className={styles.softTitle}>{t('How renewals count')}</div>
          <ul className={styles.softList}>
            <li>{t('A renewal is linked to the certificate it replaces when it is registered.')}</li>
            <li>{t('Until Training validates the renewal, the earlier certificate keeps counting, even when it becomes At Risk or Non-Compliant.')}</li>
            <li>{t('From the validation date only the renewal counts, with its new expiry date. Both records and the link are kept and past results are not rewritten.')}</li>
          </ul>
        </div>
      </div>
    </Section>
  )
}

function useHistory(review: Review, events: DecisionEvent[]): HistoryItem[] {
  const { t, fmt } = useI18n()
  const { certificate, reviewer, referenceDate } = review
  const recorded: HistoryItem[] = events.map((event) => ({ when: fmt.date(referenceDate), who: reviewer, what: event.what, state: event.state }))
  const decided: HistoryItem[] =
    review.decidedOn === null
      ? []
      : [
          certificate.validation === 'Rejected'
            ? { when: fmt.date(review.decidedOn), who: t('Training'), what: t('Rejected: {0}', review.decisionComment ?? ''), state: 'Rejected' }
            : { when: fmt.date(review.decidedOn), who: t('Training'), what: t('Validated'), state: 'Approved' },
        ]
  const registered: HistoryItem =
    review.registeredOn === null
      ? { when: '', who: t('{0} · Baseline import, Certifications.csv row {1}', certificate.person, certificate.row), what: t('Registered, waiting for validation'), state: 'Pending' }
      : { when: fmt.date(review.registeredOn), who: certificate.person, what: certificate.validation === 'Pending' ? t('Registered, waiting for validation') : t('Registered'), state: 'Pending' }
  return [
    ...recorded,
    ...decided,
    registered,
    { when: fmt.date(certificate.obtained), who: certificate.issuer, what: t('Certificate obtained'), state: 'Completed' },
  ]
}

function validationBadge(decision: Decision, review: Review, t: Translate): ReactNode {
  if (decision === 'rej' || review.certificate.validation === 'Rejected') return <StateBadge state="Rejected" />
  if (decision === 'val' || review.certificate.validation === 'Validated') return <StateBadge state="Approved" label={t('Validated')} />
  return <StateBadge state="Pending" label={t('Pending validation')} />
}

function DetailsCards({ review, decision, relOn }: { review: Review; decision: Decision; relOn: boolean }) {
  const { t, fmt } = useI18n()
  const { certificate } = review
  const relevant = decision === 'val' ? relOn : certificate.roleRelevant
  const expiry = certificate.daysToExpiry < 0 ? t('Expired {0} days ago', -certificate.daysToExpiry) : t('In {0} days', certificate.daysToExpiry)
  return (
    <>
      <SideCard title={t('Details')}>
        <Facts
          items={[
            { label: t('Certificate ID'), value: certificate.id },
            { label: t('Person'), value: review.personId ? <CellLink to={paths.training.person(review.personId)}>{certificate.person}</CellLink> : certificate.person },
            { label: t('Issuer'), value: certificate.issuer },
            { label: t('Obtained'), value: fmt.date(certificate.obtained) },
            {
              label: t('Expires'),
              value: (
                <>
                  {fmt.date(certificate.expires)}
                  <div className={styles.sub}>{expiry}</div>
                </>
              ),
            },
            { label: t('Role relevant'), value: t(relevant ? 'Yes' : 'No') },
            { label: t('Cost'), value: review.cost > 0 ? fmt.money(review.cost, 'EUR') : t('0 EUR, no approval needed') },
            ...(review.request
              ? [{ label: t('Budget request'), value: <CellLink to={paths.training.approval(review.request.id)}>{t('{0} · {1}', review.request.id, t(review.request.stateLabel))}</CellLink> }]
              : []),
            { label: t('Validation'), value: validationBadge(decision, review, t) },
          ]}
        />
      </SideCard>
      <SideCard title={t('Rule')}>
        <p className={styles.paragraph}>{t('Certification warning window: {0} days before expiry.', review.windowDays)}</p>
        <a href={paths.training.rules} className={styles.ruleLink}>
          {t('Rules and parameters')}
        </a>
      </SideCard>
    </>
  )
}

function Recorded({ review }: { review: Review }) {
  const { t, fmt } = useI18n()
  return <div className={styles.sub}>{t('Recorded in the history as {0}, {1}.', review.reviewer, fmt.date(review.referenceDate))}</div>
}

interface ModalsProps {
  review: Review
  modal: ModalKind
  close: () => void
  decision: Decision
  relOn: boolean
  setRelOn: (value: boolean) => void
  reason: string
  setReason: (value: string) => void
  rejErr: boolean
  validate: () => void
  reject: () => void
  download: () => void
  busy: boolean
  problem: DecisionProblem | null
}

function ValidateModal({ review, modal, close, decision, relOn, setRelOn, validate, busy, problem }: ModalsProps) {
  const { t, fmt } = useI18n()
  const { certificate } = review
  const effect = <StateBadge state={certificate.effect} />
  const doneFooter = (
    <>
      <ButtonLink to={paths.training.certifications} kind="out">
        {t('Back to Certifications')}
      </ButtonLink>
      <Button onClick={close}>{t('Close')}</Button>
    </>
  )
  const askFooter = (
    <>
      <Button kind="out" onClick={close}>
        {t('Cancel')}
      </Button>
      <Button busy={busy} onClick={validate}>{t('Validate')}</Button>
    </>
  )
  const done = decision === 'val'
  return (
    <Modal open={modal === 'val'} onClose={close} title={t('Validate {0} for {1}?', certificate.id, certificate.person)} footer={done ? doneFooter : askFooter}>
      {done ? (
        <div role="status" className={styles.done}>
          <div className={styles.doneTitle}>
            <StateBadge state="Approved" label={t('Validated')} />
          </div>
          <p className={styles.paragraph}>
            {relOn ? t('{0} now counts as {1} for {2}.', certificate.id, t(certificate.effect), certificate.person) : t('Validated as not role relevant. It does not count in compliance.')}
          </p>
          <Recorded review={review} />
        </div>
      ) : (
        <div className={styles.stack}>
          <label className={styles.relBox}>
            <input type="checkbox" checked={relOn} onChange={() => setRelOn(!relOn)} className={styles.relCheck} />
            <span>
              <span className={cx(styles.block, styles.strong)}>{t('Relevant to the role of {0}', certificate.person)}</span>
              <span className={cx(styles.block, styles.sub)}>{t('As registered. Only role-relevant certificates count in compliance.')}</span>
            </span>
          </label>
          {relOn ? (
            <ul className={styles.list}>
              <li>
                {`${t('It counts from today as')} `}
                {effect}
                {t(', because it expired on {0}.', fmt.date(certificate.expires))}
              </li>
              {review.impact && <li>{t('{0} stays Non-Compliant: {1} training obligations are already overdue.', certificate.person, review.impact.overdueTrainings.length)}</li>}
              {review.impact && <li>{t('The obligation rate stays {0}.', fmt.percent(review.impact.obligationRatePercent))}</li>}
            </ul>
          ) : (
            <ul className={styles.list}>
              <li>{t('It is kept as validated but does not count in compliance.')}</li>
            </ul>
          )}
          {problem && <DecisionProblemText problem={problem} subject="certificate" />}
        </div>
      )}
    </Modal>
  )
}

function RejectModal({ review, modal, close, decision, reason, setReason, rejErr, reject, busy, problem }: ModalsProps) {
  const { t } = useI18n()
  const { certificate } = review
  const done = decision === 'rej'
  const doneFooter = (
    <>
      <ButtonLink to={paths.training.certifications} kind="out">
        {t('Back to Certifications')}
      </ButtonLink>
      <Button onClick={close}>{t('Close')}</Button>
    </>
  )
  const askFooter = (
    <>
      <Button kind="out" onClick={close}>
        {t('Cancel')}
      </Button>
      <Button kind="danger" busy={busy} onClick={reject}>
        {t('Reject certificate')}
      </Button>
    </>
  )
  return (
    <Modal open={modal === 'rej'} onClose={close} title={t('Reject {0} for {1}?', certificate.id, certificate.person)} footer={done ? doneFooter : askFooter}>
      {done ? (
        <div role="status" className={styles.done}>
          <div className={styles.doneTitle}>
            <StateBadge state="Rejected" />
          </div>
          <p className={styles.paragraph}>{t('It never counts in compliance. Reason: {0}', reason.trim())}</p>
          <Recorded review={review} />
        </div>
      ) : (
        <div className={styles.stack}>
          <TextArea
            label={
              <>
                {t('Reason')} <span className={styles.hint}>{t('· required, {0} sees it', certificate.person)}</span>
              </>
            }
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            error={rejErr ? t('Enter a reason. {0} needs it to fix the registration.', certificate.person) : undefined}
          />
          <div className={styles.chips}>
            {review.rejectionReasons.map((text) => (
              <Button key={text} kind="pill" onClick={() => setReason(text)}>
                {t(text.slice(0, -1))}
              </Button>
            ))}
          </div>
          <div className={styles.sub}>{t('A rejected certificate never counts. {0} can register it again with new evidence.', certificate.person)}</div>
          {problem && <DecisionProblemText problem={problem} subject="certificate" />}
        </div>
      )}
    </Modal>
  )
}

function ViewModal({ review, modal, close, download }: ModalsProps) {
  const { t, fmt } = useI18n()
  const { certificate } = review
  return (
    <Modal
      open={modal === 'view'}
      onClose={close}
      title={t('Evidence for {0}', certificate.id)}
      width={640}
      footer={
        <>
          <Button kind="out" onClick={download}>
            <Icon name="download" size={16} strokeWidth={1.6} />
            {t('Download')}
          </Button>
          <Button onClick={close}>{t('Close')}</Button>
        </>
      }
    >
      <DocPreview
        kind={t('Certificate')}
        title={certificate.certificate}
        person={certificate.person}
        lines={[
          [t('Issuer'), certificate.issuer],
          [t('Obtained'), fmt.date(certificate.obtained)],
          [t('Expires'), fmt.date(certificate.expires)],
          [t('Reference'), certificate.id],
        ]}
      />
      <div className={styles.sub}>{t('{0} · synthetic evidence from the certification records', review.evidenceReference ?? '')}</div>
    </Modal>
  )
}

function ReviewContent({ loaded, reload }: { loaded: Review; reload: () => void }) {
  const { t } = useI18n()
  const reviewer = useReviewer(loaded.reviewer)
  const review = { ...loaded, reviewer }
  const [decision, setDecision] = useState<Decision>('')
  const [modal, setModal] = useState<ModalKind>(null)
  const [relOn, setRelOn] = useState(review.initial.roleRelevant)
  const [reason, setReason] = useState(review.initial.reason)
  const [rejErr, setRejErr] = useState(false)
  const [events, setEvents] = useState<DecisionEvent[]>([])
  const history = useHistory(review, events)
  const { download, notice } = useDocumentDownload()
  const { certificate } = review
  const detailed = review.hasRecord
  const { busy, problem, submit, reset } = useCertificationDecision({ certificationId: review.certificate.id, version: review.version, onChanged: reload })
  const rejected = decision === 'rej' || review.certificate.validation === 'Rejected'
  const pending = detailed && certificate.validation === 'Pending' && decision === ''

  const validate = async () => {
    if (!(await submit('VALIDATE', ''))) return
    setDecision('val')
    setEvents([{ state: 'Approved', what: relOn ? t('Validated, counts as role relevant') : t('Validated, not role relevant') }, ...events])
  }
  const reject = async () => {
    if (!reason.trim()) {
      setRejErr(true)
      return
    }
    if (!(await submit('REJECT', reason.trim()))) return
    setDecision('rej')
    setEvents([{ state: 'Rejected', what: t('Rejected: {0}', reason.trim()) }, ...events])
  }
  const modals: ModalsProps = {
    review,
    modal,
    close: () => setModal(null),
    decision,
    relOn,
    setRelOn,
    reason,
    setReason: (value) => {
      setReason(value)
      setRejErr(false)
    },
    rejErr,
    validate,
    reject,
    download: () => download(review.evidenceReference ?? ''),
    busy,
    problem,
  }
  const nowPhase = review.phases.find((phase) => phase.state === certificate.effect)

  return (
    <>
      <BackLink to={paths.training.certifications}>{t('Certifications')}</BackLink>
      <PageHeader
        status={rejected ? 'Rejected' : decision === 'val' || certificate.validation === 'Validated' ? 'Approved' : 'Pending'}
        statusLabel={rejected ? t('Rejected') : decision === 'val' || certificate.validation === 'Validated' ? t('Validated') : t('Pending validation')}
        title={certificate.certificate}
        subtitle={t('{0} · {1} · {2}', certificate.id, certificate.person, certificate.issuer)}
        actions={
          pending ? (
            <>
              <Button kind="out" onClick={() => { setRejErr(false); reset(); setModal('rej') }}>
                {t('Reject')}
              </Button>
              <Button onClick={() => { reset(); setModal('val') }}>{t('Validate')}</Button>
            </>
          ) : (
            <ButtonLink to={paths.training.certifications} kind="out">
              {t('Back to Certifications')}
            </ButtonLink>
          )
        }
      />
      <TwoColumns
        main={
          <>
            {detailed ? (
              <>
                <Section title={t('Evidence')}>
                  <Attachment kind="file" name={review.evidenceReference} meta={t('Evidence reference given at registration')} onView={() => setModal('view')} onDownload={modals.download} />
                </Section>
                <ComparisonSection review={review} />
                <Section title={t('Compliance impact')} note={t('Certification warning window: {0} days', review.windowDays)}>
                  <div className={styles.stack}>
                    <Lead review={review} decision={decision} relOn={relOn} />
                    <div className={styles.phases}>
                      {review.phases.map((phase) => (
                        <Phase key={phase.state} phase={phase} now={phase === nowPhase} review={review} />
                      ))}
                    </div>
                    {(decision === '' || (decision === 'val' && relOn)) && <Effect review={review} decision={decision} />}
                  </div>
                </Section>
                <RenewalSection review={review} />
              </>
            ) : (
              <EmptyState title={t('No results')} text={t('There is no more detail for this record in the sample data.')} />
            )}
            <Section title={t('History')}>
              <History items={history} />
            </Section>
          </>
        }
        side={<DetailsCards review={review} decision={decision} relOn={relOn} />}
      />
      {notice}
      {detailed && (
        <>
          <ViewModal {...modals} />
          <ValidateModal {...modals} />
          <RejectModal {...modals} />
        </>
      )}
    </>
  )
}

export default function CertificationReview() {
  const { t } = useI18n()
  const { certificationId = '' } = useParams()
  const review = useCertificationReview(certificationId)
  return (
    <Page title={t('Lighthouse · {0}', certificationId)} width="wide">
      <AsyncContent
        resource={review}
        skeleton={<DetailPageSkeleton />}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data === null}
        empty={<EmptyState title={t('Certificate not found')} text={t('No certificate has this ID.')} />}
      >
        {(data) => (data ? <ReviewContent loaded={data} reload={review.reload} /> : null)}
      </AsyncContent>
    </Page>
  )
}
