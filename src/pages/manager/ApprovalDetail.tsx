import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { LiveBrief } from '../../components/Brief/LiveBrief'
import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Attachment } from '../../components/Files/Attachment'
import { History } from '../../components/Flow/History'
import type { HistoryItem } from '../../components/Flow/History'
import { Steps } from '../../components/Flow/Steps'
import type { FlowItem } from '../../components/Flow/flowStates'
import { Facts, Lines, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { DetailSkeleton, PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton, SkeletonBar } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Tag } from '../../components/Tag/Tag'
import { Toast } from '../../components/Toast/Toast'
import { useApprovalBrief } from '../../hooks/useApprovalBrief'
import { useApprovalDetail } from '../../hooks/useApprovalDetail'
import { useDocumentDownload } from '../../hooks/useDocumentDownload'
import { useFinanceDecision } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { BriefSubject } from '../../services/approval-brief'
import type { ApprovalDetailRecord, ApprovalDetailView, RequestStep } from '../../services/types/manager'
import { ApprovalDecisionModals } from './ApprovalDecisionModals'
import { EvidenceModal } from './EvidenceModal'
import { decisionText, timeToFinish } from './managerText'
import styles from './ApprovalDetail.module.css'

type Decision = '' | 'ok' | 'no'
type Panel = 'price' | 'assign' | 'act'
type Modal = 'approve' | 'reject' | 'quote' | null

function stepItems(steps: RequestStep[], t: ReturnType<typeof useI18n>['t'], fmt: ReturnType<typeof useI18n>['fmt']): FlowItem[] {
  return steps.map((step) => {
    const date = step.date ? fmt.date(step.date) : ''
    const who = step.status === 'done' && date ? t('Approved {0}', date) : step.status === 'now' && date ? t('Waiting since {0}', date) : date
    return { name: t(step.role), state: step.status, who }
  })
}

function useSteps(view: ApprovalDetailView, record: ApprovalDetailRecord, decision: Decision): FlowItem[] {
  const { t, fmt } = useI18n()
  const decided = fmt.date(record.decisionDate)
  const manager = t('Manager')
  const training = t('Training')
  const finance = t('Finance')
  const financeLocked = view.reachesFinance ? t('After Training · paid request') : t('Not needed, the course is free')
  if (decision === 'ok') {
    return [
      { name: manager, state: 'done', who: t('You · {0}', decided) },
      { name: training, state: 'now', who: t('Waiting since {0}', decided) },
      { name: finance, state: view.reachesFinance ? 'locked' : 'skip', who: financeLocked },
    ]
  }
  if (decision === 'no') {
    return [
      { name: manager, state: 'no', who: t('You · {0}', decided) },
      { name: training, state: 'skip', who: t('Not needed after a rejection') },
      { name: finance, state: 'skip', who: t('Not needed after a rejection') },
    ]
  }
  if (!view.target && view.steps) return stepItems(view.steps, t, fmt)
  return [
    { name: manager, state: 'now', who: t('You · waiting since {0}', fmt.date(record.waitingSince)) },
    { name: training, state: 'locked', who: t('After you approve') },
    { name: finance, state: 'locked', who: financeLocked },
  ]
}

function Brief({ view, record, open }: { view: ApprovalDetailView; record: ApprovalDetailRecord; open: (panel: Panel) => void }) {
  const { t, fmt } = useI18n()
  const { request } = view
  const { brief, catalogueCost } = record
  if (!brief || !catalogueCost) return null
  return (
    <section aria-labelledby="brief_h" className={styles.brief}>
      <div className={styles.briefHead}>
        <h2 id="brief_h" className={styles.briefTitle}>
          {t('Approval brief')}
        </h2>
        <Tag tone="ai">{t('Written by AI from the data')}</Tag>
      </div>
      <Lines
        items={[
          { label: t('Requested cost'), value: fmt.money(request.cost.amount, request.cost.currency) },
          { label: t('Catalogue price'), value: <NumButton onClick={() => open('price')}>{fmt.money(catalogueCost.amount, catalogueCost.currency)}</NumButton> },
          { label: t('Already assigned'), value: <NumButton onClick={() => open('assign')}>{t('Mandatory, due {0}', fmt.date(brief.assignment.dueDate))}</NumButton> },
          { label: t('Activity on this course'), value: <NumButton onClick={() => open('act')}>{t('None recorded')}</NumButton> },
        ]}
      />
      <div>
        <div className={styles.briefLabel}>{t('Free alternatives in the catalogue')}</div>
        <ul className={styles.alternatives}>
          {brief.freeAlternatives.map((course) => (
            <li key={course.id}>{t('{0} · {1} · {2} · free', course.title, course.id, course.provider)}</li>
          ))}
        </ul>
      </div>
      <p className={styles.briefNote}>{t('The decision is yours. The brief only restates what the data says.')}</p>
    </section>
  )
}

function LiveBriefSection({ view, record }: { view: ApprovalDetailView; record: ApprovalDetailRecord }) {
  const { t } = useI18n()
  const { request } = view
  const subject = useMemo<BriefSubject | null>(
    () =>
      record.courseId === '' || request.certification
        ? null
        : {
            requestId: request.id,
            personId: record.personId,
            person: request.person,
            courseId: record.courseId,
            course: request.subject,
            provider: request.provider || null,
            costEur: request.cost.amount,
            sent: request.sent,
            justification: record.justification.text || null,
          },
    [request, record],
  )
  const { records, insight } = useApprovalBrief(subject, 'manager')
  if (subject === null) return null
  return (
    <section aria-labelledby="brief_h" className={styles.brief}>
      <div className={styles.briefHead}>
        <h2 id="brief_h" className={styles.briefTitle}>
          {t('Approval brief')}
        </h2>
        {insight.phase === 'ready' && insight.data && <Tag tone="ai">{t('Written by AI from the data')}</Tag>}
      </div>
      {records.phase === 'ready' && records.data ? (
        <LiveBrief subject={subject} records={records.data} insight={insight} note={t('The decision is yours. The brief only restates what the data says.')} />
      ) : records.phase === 'error' ? (
        <p className={styles.briefNote}>{t('The records for this brief are not available right now.')}</p>
      ) : (
        <Skeleton>
          <SkeletonBar width={80} />
          <SkeletonBar width={60} />
          <SkeletonBar width={70} />
        </Skeleton>
      )}
    </section>
  )
}

function useHistory(view: ApprovalDetailView, record: ApprovalDetailRecord, decision: Decision, reason: string): HistoryItem[] {
  const { t, fmt } = useI18n()
  const sent: HistoryItem = { when: fmt.date(view.request.sent), who: view.request.person, what: t('Request sent'), state: 'Pending' }
  const mine = { when: fmt.date(record.decisionDate), who: record.approver }
  if (decision === 'ok') return [{ ...mine, what: t('Approved by the Manager'), state: 'Approved' }, sent]
  if (decision === 'no') return [{ ...mine, what: t('Rejected by the Manager: {0}', reason), state: 'Rejected' }, sent]
  const decided: HistoryItem[] = view.decisions
    .slice()
    .reverse()
    .map((item) => ({ when: fmt.date(item.date), who: t(item.by), what: decisionText(item.by, item.outcome, t), state: item.outcome === 'approved' ? 'Approved' : 'Rejected' }))
  return [...decided, sent]
}

function SideCards({ view, record }: { view: ApprovalDetailView; record: ApprovalDetailRecord }) {
  const { t, fmt } = useI18n()
  const { request, requester } = view
  const missing = <span className={styles.missing}>{t('missing')}</span>
  return (
    <>
      <SideCard title={t('Request')}>
        <Facts
          items={[
            { label: t('Request'), value: request.id },
            { label: t('Type'), value: t(request.type) },
            request.certification
              ? { label: t('Certification'), value: `${request.certification.id} · ${request.certification.name}` }
              : { label: t('Course'), value: `${record.courseId} · ${request.provider}` },
            { label: t('Duration'), value: request.durationHours === null ? missing : fmt.duration(request.durationHours) },
            { label: t('Requested cost'), value: fmt.money(request.cost.amount, request.cost.currency) },
            { label: t('Catalogue price'), value: record.catalogueCost ? fmt.money(record.catalogueCost.amount, record.catalogueCost.currency) : missing },
            { label: t('Cost centre'), value: record.costCentre ?? missing },
            { label: t('Sent'), value: fmt.date(request.sent) },
          ]}
        />
      </SideCard>
      {requester && (
        <SideCard title={request.person}>
          <Facts
            items={[
              { label: t('State'), value: <StateBadge state={requester.state} /> },
              { label: t('Overdue'), value: requester.overdueCount },
              { label: t('Time to finish'), value: timeToFinish(requester, t, fmt) },
              { label: t('Business unit'), value: requester.businessUnit ?? t('missing') },
              { label: t('Employee type'), value: t(requester.employeeType) },
              { label: t('Job title'), value: requester.jobTitle },
            ]}
          />
        </SideCard>
      )}
    </>
  )
}

const PANEL_NOTE = { price: 'price', assign: 'assignment', act: 'activity' } as const

function Panels({ record, panel, close }: { record: ApprovalDetailRecord; panel: Panel | null; close: () => void }) {
  const { t, fmt } = useI18n()
  const { evidence, brief, catalogueCost } = record
  if (!evidence || !brief || !catalogueCost) return null
  const note = panel ? evidence[PANEL_NOTE[panel]] : null
  const big = panel === 'price' ? fmt.money(catalogueCost.amount, catalogueCost.currency) : panel === 'assign' ? fmt.date(brief.assignment.dueDate) : t('None recorded')
  return (
    <Drawer open={panel !== null} onClose={close} title={t('Where this comes from')}>
      {note && <EvidencePanel big={big} how={t(note.how)} source={note.sources.map((source) => t(source))} />}
    </Drawer>
  )
}

function RequestOnly({ view }: { view: ApprovalDetailView }) {
  const { t, fmt } = useI18n()
  const { request } = view
  return (
    <>
      <BackLink to={paths.manager.approvals}>{t('Approvals')}</BackLink>
      <PageHeader
        status={request.state}
        statusLabel={t(request.status)}
        title={subjectText(request.subject, request.certification, t)}
        subtitle={t('{0} · {1} · {2} · sent {3}', request.id, request.person, fmt.money(request.cost.amount, request.cost.currency), fmt.date(request.sent))}
      />
      <EmptyState title={t('Request')} text={request.bucket === 'wait' ? t('The decision is not available for this request: its approval brief is not in the demo data.') : t('No further details are available for this request.')} />
    </>
  )
}

function FullDetail({ view, record, reload }: { view: ApprovalDetailView; record: ApprovalDetailRecord; reload: () => void }) {
  const { t, fmt } = useI18n()
  const { request } = view
  const [decision, setDecision] = useState<Decision>('')
  const [reason, setReason] = useState('')
  const [modal, setModal] = useState<Modal>(null)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [toast, setToast] = useState('')
  const { download, notice } = useDocumentDownload()
  const steps = useSteps(view, record, decision)
  const history = useHistory(view, record, decision, reason)
  const { busy, problem, submit, reset } = useFinanceDecision({ requestId: request.id, target: view.target, onChanged: reload })
  const canDecide = view.target !== null && decision === ''
  const status = decision === '' ? t(request.status) : decision === 'ok' ? t('Waiting for Training') : t('Rejected by you')
  const decidedOn = fmt.date(record.decisionDate)
  const quote = request.document?.kind === 'quote' ? request.document : null
  const openModal = (kind: 'approve' | 'reject') => {
    reset()
    setModal(kind)
  }
  const approve = async (note: string) => {
    if (!(await submit('APPROVE', note.trim()))) return
    setDecision('ok')
    setModal(null)
    setToast(t('{0} approved. It moves to Training.', request.id))
  }
  const reject = async () => {
    if (!(await submit('REJECT', reason.trim()))) return
    setDecision('no')
    setModal(null)
    setToast(t('{0} rejected. {1} is notified.', request.id, request.person))
  }
  return (
    <>
      <BackLink to={paths.manager.approvals}>{t('Approvals')}</BackLink>
      <PageHeader
        status={decision === 'no' ? 'Rejected' : request.state}
        statusLabel={status}
        title={subjectText(request.subject, request.certification, t)}
        subtitle={t('{0} · {1} · {2} · sent {3}', request.id, request.person, fmt.money(request.cost.amount, request.cost.currency), fmt.date(request.sent))}
        actions={
          canDecide ? (
            <>
              <Button kind="out" onClick={() => openModal('reject')}>
                {t('Reject')}
              </Button>
              <Button onClick={() => openModal('approve')}>{t('Approve')}</Button>
            </>
          ) : decision !== '' ? (
            <span className={styles.decided}>{decision === 'ok' ? t('You approved on {0}', decidedOn) : t('You rejected on {0}', decidedOn)}</span>
          ) : undefined
        }
      />
      <TwoColumns
        main={
          <>
            <Section title={t('Where it is')}>
              <Steps items={steps} />
            </Section>
            <Brief view={view} record={record} open={setPanel} />
            {record.brief === null && <LiveBriefSection view={view} record={record} />}
            <Section title={t('Justification')}>
              <blockquote className={styles.quote}>{record.justification.text}</blockquote>
              <p className={styles.small}>{t('Written by {0} on {1}', request.person, fmt.date(record.justification.writtenOn))}</p>
            </Section>
            {quote && (
              <Section title={t('Attachments')}>
                <Attachment
                  name={quote.fileName}
                  meta={t('PDF · quote for {0} · added {1}', fmt.money(quote.amount.amount, quote.amount.currency), fmt.date(quote.date))}
                  onView={() => setModal('quote')}
                  onDownload={() => download(quote.fileName)}
                />
              </Section>
            )}
            <Section title={t('History')}>
              <History items={history} />
            </Section>
          </>
        }
        side={<SideCards view={view} record={record} />}
      />
      <Panels record={record} panel={panel} close={() => setPanel(null)} />
      <ApprovalDecisionModals
        view={view}
        record={record}
        modal={modal === 'approve' || modal === 'reject' ? modal : null}
        reason={reason}
        setReason={setReason}
        onClose={() => setModal(null)}
        busy={busy}
        problem={problem}
        onApprove={approve}
        onReject={reject}
      />
      <EvidenceModal document={modal === 'quote' ? quote : null} onDownload={download} onClose={() => setModal(null)} />
      {notice}
      <Toast open={toast !== ''} dismissible onClose={() => setToast('')}>
        {toast}
      </Toast>
    </>
  )
}

function ApprovalDetailSkeleton() {
  return (
    <Skeleton>
      <PageHeaderSkeleton />
      <DetailSkeleton />
    </Skeleton>
  )
}

export default function ApprovalDetail() {
  const { t } = useI18n()
  const { requestId = '' } = useParams()
  const approval = useApprovalDetail(requestId)
  return (
    <Page title={t('Lighthouse · {0}', requestId)} width="wide">
      <AsyncContent
        resource={approval}
        skeleton={<ApprovalDetailSkeleton />}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data === null}
        empty={<EmptyState title={t('Request')} text={t('No further details are available for this request.')} />}
      >
        {(data) => (data?.detail ? <FullDetail view={data} record={data.detail} reload={approval.reload} /> : data ? <RequestOnly view={data} /> : null)}
      </AsyncContent>
    </Page>
  )
}
