import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { LiveBrief } from '../../components/Brief/LiveBrief'
import { Button, ButtonLink } from '../../components/Button/Button'
import { CellLink } from '../../components/DataTable'
import { Drawer } from '../../components/Drawer/Drawer'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { History } from '../../components/Flow/History'
import type { HistoryItem } from '../../components/Flow/History'
import { Steps } from '../../components/Flow/Steps'
import type { FlowItem } from '../../components/Flow/flowStates'
import { TextArea } from '../../components/Form/TextArea'
import { Icon } from '../../components/Icon/Icon'
import { Facts, Lines, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Modal } from '../../components/Modal/Modal'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton, SkeletonBar } from '../../components/Skeleton/Skeleton'
import { Tag } from '../../components/Tag/Tag'
import { useApprovalBrief } from '../../hooks/useApprovalBrief'
import { useFinanceDecision } from '../../hooks/useFinanceDecision'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useReviewer } from '../../hooks/useReviewer'
import { useTrainingRequestDetail } from '../../hooks/useTrainingRequestDetail'
import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { BriefSubject } from '../../services/approval-brief'
import type { ApprovalDecision, TrainingRequestDetail } from '../../services/types/training-admin'
import { DecisionProblemText } from './DecisionProblemText'
import styles from './RequestDetail.module.css'

type Decision = '' | 'ok' | 'no'
type Panel = 'done' | 'price' | 'assign' | 'others'
type Modals = 'ok' | 'no' | null

function useStepItems(detail: TrainingRequestDetail, decision: Decision): FlowItem[] {
  const { t, fmt } = useI18n()
  const { request, steps, referenceDate } = detail
  const waitingForMe = request.decidable
  return steps.map((step) => {
    const date = step.date ? fmt.date(step.date) : null
    const mine = step.role === 'Training' && waitingForMe
    const name = t(step.role)
    if (decision === 'ok' && step.role === 'Training') return { name, state: 'done', who: t('You approved {0}', fmt.date(referenceDate)) }
    if (decision === 'ok' && step.role === 'Finance') return { name, state: 'now', who: t('Waiting since {0}', fmt.date(referenceDate)) }
    if (decision === 'no' && step.role === 'Training') return { name, state: 'no', who: t('You rejected {0}', fmt.date(referenceDate)) }
    if (decision === 'no' && step.role === 'Finance') return { name, state: 'skip', who: t('The request ended') }
    if (step.status === 'done') return { name, state: 'done', who: date ? t('Approved {0}', date) : '' }
    if (step.status === 'now') return { name, state: 'now', who: mine && date ? t('You · waiting since {0}', date) : date ? t('Waiting since {0}', date) : '' }
    if (step.status === 'locked') return { name, state: 'locked', who: waitingForMe && step.role === 'Finance' ? t('After you, because it costs {0}', fmt.money(request.costEur, 'EUR')) : '' }
    if (step.status === 'skip') return { name, state: 'skip', who: t('The request ended') }
    return { name, state: 'no', who: '' }
  })
}

const DECISION_TEXT = {
  Manager: { Approved: 'Approved by the Manager', Rejected: 'Rejected by the Manager' },
  Training: { Approved: 'Approved by Training', Rejected: 'Rejected by Training' },
  Finance: { Approved: 'Approved by Finance', Rejected: 'Rejected by Finance' },
} as const

function decisionText(role: ApprovalDecision['role'], outcome: ApprovalDecision['outcome'], t: ReturnType<typeof useI18n>['t']): string {
  return t(DECISION_TEXT[role][outcome])
}

function useHistoryItems(detail: TrainingRequestDetail, decision: Decision, reason: string): HistoryItem[] {
  const { t, fmt } = useI18n()
  const { request, decisions, reviewer, referenceDate } = detail
  const reference = fmt.date(referenceDate)
  const decided: HistoryItem[] = decisions
    .slice()
    .reverse()
    .map((item) => ({
      when: fmt.date(item.date),
      who: t(item.role),
      what: decisionText(item.role, item.outcome, t),
      state: item.outcome,
    }))
  const mine: HistoryItem[] =
    decision === 'ok'
      ? [{ when: reference, who: `${reviewer} · ${t('Training')}`, what: request.costEur > 0 ? t('Approved by Training, sent to Finance') : t('Approved by Training'), state: 'Approved' }]
      : decision === 'no'
        ? [{ when: reference, who: `${reviewer} · ${t('Training')}`, what: t('Rejected by Training'), state: 'Rejected', note: t('Reason: {0}', reason.trim()) }]
        : []
  return [...mine, ...decided, { when: fmt.date(request.sent), who: request.person, what: t('Request sent'), state: 'Pending', sent: true }]
}

function Notice({ tone, title, text }: { tone: 'blue' | 'red'; title: string; text: string }) {
  return (
    <div role="status" className={styles.notice}>
      <span className={`${styles.noticeIcon} ${styles[tone]}`}>
        <Icon name={tone === 'blue' ? 'check' : 'cross'} size={22} strokeWidth={1.6} />
      </span>
      <div className={styles.noticeBody}>
        <div className={`${styles.noticeTitle} ${styles[tone]}`}>{title}</div>
        <div>{text}</div>
      </div>
    </div>
  )
}

function DecisionNotice({ detail, decision }: { detail: TrainingRequestDetail; decision: Decision }) {
  const { t, fmt } = useI18n()
  const reference = fmt.date(detail.referenceDate)
  const { request } = detail
  if (decision === 'ok' && request.costEur === 0)
    return <Notice tone="blue" title={t('Approved by Training on {0}', reference)} text={t('Request {0} is fully approved, because the course is free. {1} sees the result in Lighthouse.', request.id, request.person)} />
  if (decision === 'ok')
    return (
      <Notice
        tone="blue"
        title={t('Approved by Training on {0}', reference)}
        text={t('{0} now waits for Finance, because it costs {1}. Finance and {2} see the new step in Lighthouse.', request.id, fmt.money(request.costEur, 'EUR'), request.person)}
      />
    )
  if (decision === 'no')
    return <Notice tone="red" title={t('Rejected by Training on {0}', reference)} text={t('The request ended here and Finance will not see it. {0} sees the reason in Lighthouse.', request.person)} />
  return null
}

function personPathOf(detail: TrainingRequestDetail): string | null {
  return detail.personId === null ? null : paths.training.businessUnitPerson(detail.request.businessUnit, detail.personId)
}

function PersonName({ detail }: { detail: TrainingRequestDetail }) {
  const path = personPathOf(detail)
  return path ? <CellLink to={path}>{detail.request.person}</CellLink> : <>{detail.request.person}</>
}

function LiveRequestBrief({ detail }: { detail: TrainingRequestDetail }) {
  const { t } = useI18n()
  const { request, personId, justification } = detail
  const subject = useMemo<BriefSubject | null>(
    () =>
      personId === null || request.courseId === '' || request.certification
        ? null
        : {
            requestId: request.id,
            personId,
            person: request.person,
            courseId: request.courseId,
            course: request.course,
            provider: null,
            costEur: request.costEur,
            sent: request.sent,
            justification,
          },
    [request, personId, justification],
  )
  const { records, insight } = useApprovalBrief(subject, 'training')
  if (subject === null) return <EmptyState title={t('No results')} text={t('There is no more detail for this record in the sample data.')} />
  if (records.phase === 'error') return <p className={styles.small}>{t('The records for this brief are not available right now.')}</p>
  if (records.phase !== 'ready' || !records.data)
    return (
      <Skeleton>
        <SkeletonBar width={80} />
        <SkeletonBar width={60} />
        <SkeletonBar width={70} />
      </Skeleton>
    )
  return <LiveBrief subject={subject} records={records.data} insight={insight} note={t('Written by AI from the records behind each value. The decision is yours.')} personPath={personPathOf(detail) ?? undefined} />
}

function Brief({ detail, open }: { detail: TrainingRequestDetail; open: (panel: Panel) => void }) {
  const { t, tr, fmt } = useI18n()
  const { request, brief } = detail
  if (!brief) return <LiveRequestBrief detail={detail} />
  const price = fmt.money(detail.catalogueCostEur ?? 0, 'EUR')
  return (
    <div className={styles.brief}>
      <p className={styles.briefLead}>
        {t(
          'The request asks {0} for a course that costs {1} in the catalogue. {2} completed it on {3} and already has it as a mandatory assignment.',
          fmt.money(request.costEur, 'EUR'),
          price,
          request.person,
          fmt.date(brief.completedOn),
        )}
      </p>
      <Lines
        items={[
          { label: t('Completed this course'), value: <NumButton onClick={() => open('done')}>{fmt.date(brief.completedOn)}</NumButton> },
          {
            label: t('Catalogue price'),
            value: (
              <>
                <NumButton onClick={() => open('price')}>{price}</NumButton>
                <span className={styles.mutedText}>{` ${t('· request asks {0}', fmt.money(request.costEur, 'EUR'))}`}</span>
              </>
            ),
          },
          { label: t('Already assigned'), value: <NumButton onClick={() => open('assign')}>{t('Mandatory, target {0}', fmt.date(brief.assignment.targetDate))}</NumButton> },
          {
            label: tr('Other requests from {0}', <PersonName detail={detail} />),
            value: <NumButton onClick={() => open('others')}>{detail.otherRequests.length === 0 ? t('None') : detail.otherRequests.join(', ')}</NumButton>,
          },
        ]}
      />
      <div className={styles.small}>{t('Written by AI from the records behind each value. The decision is yours.')}</div>
    </div>
  )
}

function Missing({ value }: { value: string | null }) {
  const { t } = useI18n()
  return value ? <>{value}</> : <span className={styles.mutedText}>{t('missing')}</span>
}

function DetailsCard({ detail }: { detail: TrainingRequestDetail }) {
  const { t, fmt } = useI18n()
  const { request } = detail
  return (
    <SideCard title={t('Details')}>
      <Facts
        items={[
          { label: t('Request'), value: request.id },
          ...(request.certification ? [{ label: t('Certification'), value: <RequestSubject title={request.course} certification={request.certification} certificationPath={paths.training.certification} /> }] : []),
          { label: t('Sent'), value: fmt.date(request.sent) },
          { label: t('Cost'), value: fmt.money(request.costEur, 'EUR') },
          { label: t('Catalogue price'), value: detail.catalogueCostEur === null ? <Missing value={null} /> : fmt.money(detail.catalogueCostEur, 'EUR') },
          { label: t('Duration'), value: detail.durationHours === null ? <Missing value={null} /> : fmt.duration(detail.durationHours) },
          ...(detail.hasRecord ? [{ label: t('Cost centre'), value: <Missing value={detail.costCentre} /> }] : []),
          { label: t('Business unit'), value: <CellLink to={paths.training.businessUnit(request.businessUnit)}>{request.businessUnit}</CellLink> },
          ...(detail.hasRecord ? [{ label: t('Manager'), value: <Missing value={detail.manager} /> }] : []),
        ]}
      />
      {detail.hasRecord && <p className={styles.sideNote}>{t('The request file has no cost centre. The HR file has no manager for {0}.', request.person)}</p>}
    </SideCard>
  )
}

function Panels({ detail, panel, close }: { detail: TrainingRequestDetail; panel: Panel | null; close: () => void }) {
  const { t, fmt } = useI18n()
  const { request, brief, completion } = detail
  const titles: Record<Panel, string> = { done: t('Completed this course'), price: t('Catalogue price'), assign: t('Already assigned'), others: t('Other requests') }
  let body: ReactNode = null
  if (panel === 'done' && brief && completion)
    body = (
      <EvidencePanel
        big={fmt.date(brief.completedOn)}
        how={t(
          'First completion date of {0}, {1}, for {2} in the IFCAM extract. Success is Yes. Time spent {3}.',
          completion.code,
          request.course,
          request.person,
          fmt.duration(completion.spentHours),
        )}
        extra={
          <Lines
            items={[
              { label: t('Session'), value: completion.session },
              { label: t('Registered'), value: fmt.date(completion.registeredOn) },
              { label: `Scan'UP version, ${completion.scanCode}`, value: t('Completed {0}, row {1}', fmt.date(completion.scanCompletedOn), completion.scanRow) },
            ]}
          />
        }
        source={[t('{0}, row {1}', completion.sourceFile, completion.sourceRow)]}
      />
    )
  if (panel === 'price' && brief)
    body = (
      <EvidencePanel
        big={fmt.money(detail.catalogueCostEur ?? 0, 'EUR')}
        how={t('CostEUR of {0} in the catalogue. Request {1} asks {2}.', request.courseId, request.id, fmt.money(request.costEur, 'EUR'))}
        source={[t('Training_Catalogue.csv, row {0}, {1}', detail.catalogueRow ?? '', request.courseId), t('Training_Requests.csv, row {0}, {1}', detail.requestRow, request.id)]}
      />
    )
  if (panel === 'assign' && brief)
    body = (
      <EvidencePanel
        big={t(brief.assignment.type)}
        how={t('Assignment {0} gives {1} to {2} as mandatory. Assigned {3}, target date {4}.', brief.assignment.id, request.courseId, request.person, fmt.date(brief.assignment.assignedOn), fmt.date(brief.assignment.targetDate))}
        source={[t('Training_Assignments.csv, row {0}, {1}', brief.assignment.row, brief.assignment.id)]}
      />
    )
  if (panel === 'others' && brief)
    body = (
      <EvidencePanel
        big={detail.otherRequests.length === 0 ? t('None') : detail.otherRequests.join(', ')}
        how={t('Requests in the requests file from the same person as {0}. {0} is the only one.', request.id)}
        source={[t('Training_Requests.csv, {0} rows', detail.requestCount)]}
      />
    )
  return (
    <Drawer open={panel !== null && body !== null} onClose={close} title={panel ? titles[panel] : ''}>
      {body}
    </Drawer>
  )
}

interface DecisionModalsProps {
  detail: TrainingRequestDetail
  modal: Modals
  close: () => void
  approve: () => void
  reject: () => void
  reason: string
  setReason: (value: string) => void
  tried: boolean
  busy: boolean
  problem: DecisionProblem | null
}

function Summary({ detail }: { detail: TrainingRequestDetail }) {
  const { t, fmt } = useI18n()
  const { request } = detail
  return (
    <div className={styles.summary}>
      <div className={styles.summaryTitle}>
        <RequestSubject title={request.course} certification={request.certification} certificationPath={paths.training.certification} />
      </div>
      <div className={styles.small}>{t('{0} · {1} · {2} · sent {3}', request.id, request.person, fmt.money(request.costEur, 'EUR'), fmt.date(request.sent))}</div>
    </div>
  )
}

function Caution({ detail }: { detail: TrainingRequestDetail }) {
  const { t, fmt } = useI18n()
  const { request, brief } = detail
  if (!brief) return null
  return (
    <div className={styles.caution}>
      <Icon name="bang" size={18} strokeWidth={1.7} />
      <div className={styles.cautionBody}>
        <div className={styles.cautionTitle}>{t('Before you approve')}</div>
        <ul className={styles.cautionList}>
          <li>{t('{0} completed this course on {1}.', request.person, fmt.date(brief.completedOn))}</li>
          <li>{t('The catalogue price is {0}.', fmt.money(detail.catalogueCostEur ?? 0, 'EUR'))}</li>
          <li>{t('It is already assigned to {0} as mandatory.', request.person)}</li>
        </ul>
      </div>
    </div>
  )
}

function reasonPresets(detail: TrainingRequestDetail, t: ReturnType<typeof useI18n>['t'], fmt: ReturnType<typeof useI18n>['fmt']) {
  const { request, brief } = detail
  if (!brief) return []
  return [
    { label: t('Completed on {0}', fmt.date(brief.completedOn)), text: t('{0} already completed this course on {1}.', request.person, fmt.date(brief.completedOn)) },
    { label: t('Catalogue price {0}', fmt.money(detail.catalogueCostEur ?? 0, 'EUR')), text: t('The course costs {0} in the catalogue.', fmt.money(detail.catalogueCostEur ?? 0, 'EUR')) },
    { label: t('Already assigned as mandatory'), text: t('The course is already assigned to {0} as mandatory.', request.person) },
  ]
}

function DecisionModals({ detail, modal, close, approve, reject, reason, setReason, tried, busy, problem }: DecisionModalsProps) {
  const { t, fmt } = useI18n()
  const { request } = detail
  const presets = reasonPresets(detail, t, fmt)
  const addPreset = (text: string) => setReason(reason.includes(text) ? reason : `${reason.trim() ? `${reason.trim()} ` : ''}${text}`)
  return (
    <>
      <Modal
        open={modal === 'ok'}
        onClose={close}
        title={t('Approve {0}?', request.id)}
        footer={
          <>
            <Button kind="out" onClick={close}>
              {t('Cancel')}
            </Button>
            <Button busy={busy} onClick={approve}>{request.costEur > 0 ? t('Approve and send to Finance') : t('Approve')}</Button>
          </>
        }
      >
        <Summary detail={detail} />
        <p className={styles.paragraph}>
          {request.costEur > 0
            ? t('{0} moves to Finance, because it costs {1}. Finance makes the final decision, and {2} sees the new step.', request.id, fmt.money(request.costEur, 'EUR'), request.person)
            : t('Approving {0} completes it, because the course is free. {1} sees the result.', request.id, request.person)}
        </p>
        <Caution detail={detail} />
        {problem && <DecisionProblemText problem={problem} subject="request" />}
      </Modal>
      <Modal
        open={modal === 'no'}
        onClose={close}
        title={t('Reject {0}?', request.id)}
        footer={
          <>
            <Button kind="out" onClick={close}>
              {t('Cancel')}
            </Button>
            <Button kind="danger" busy={busy} onClick={reject}>
              {t('Reject request')}
            </Button>
          </>
        }
      >
        <Summary detail={detail} />
        <p className={styles.paragraph}>{t('Rejecting ends the request here. Finance never sees it, and {0} sees the reason.', request.person)}</p>
        <TextArea
          label={
            <>
              {t('Reason')} <span className={styles.hint}>{t('· required')}</span>
            </>
          }
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={tried && !reason.trim() ? t('Write a reason. {0} sees it.', request.person) : undefined}
        />
        {presets.length > 0 && (
          <div>
            <div className={styles.chipsLabel}>{t('Add a fact from the brief')}</div>
            <div className={styles.chips}>
              {presets.map((preset) => (
                <Button key={preset.label} kind="pill" onClick={() => addPreset(preset.text)}>
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
        )}
        {problem && <DecisionProblemText problem={problem} subject="request" />}
      </Modal>
    </>
  )
}

function statusOf(detail: TrainingRequestDetail, decision: Decision, t: ReturnType<typeof useI18n>['t']) {
  if (decision === 'ok' && detail.request.costEur === 0) return { state: 'Approved' as const, label: t('Approved') }
  if (decision === 'ok') return { state: 'Pending' as const, label: t('Waiting for Finance') }
  if (decision === 'no') return { state: 'Rejected' as const, label: t('Rejected by Training') }
  return { state: detail.request.stateKey, label: t(detail.request.status) }
}

function DetailContent({ loaded, reload }: { loaded: TrainingRequestDetail; reload: () => void }) {
  const reviewer = useReviewer(loaded.reviewer)
  const detail = { ...loaded, reviewer }
  const { t, fmt } = useI18n()
  const [decision, setDecision] = useState<Decision>('')
  const [panel, setPanel] = useState<Panel | null>(null)
  const [modal, setModal] = useState<Modals>(null)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const steps = useStepItems(detail, decision)
  const history = useHistoryItems(detail, decision, reason)
  const { request } = detail
  const status = statusOf(detail, decision, t)
  const canDecide = request.decidable && decision === ''
  const { busy, problem, submit, reset } = useFinanceDecision({ requestId: request.id, target: detail.target, onChanged: reload })

  const finish = (outcome: Decision) => {
    setDecision(outcome)
    setModal(null)
    setPanel(null)
  }
  const approve = async () => {
    if (await submit('APPROVE', '')) finish('ok')
  }
  const reject = async () => {
    if (!reason.trim()) {
      setTried(true)
      return
    }
    if (await submit('REJECT', reason.trim())) finish('no')
  }
  const openModal = (kind: Modals) => {
    reset()
    setModal(kind)
  }

  return (
    <>
      <BackLink to={paths.training.approvals}>{t('Approvals')}</BackLink>
      <PageHeader
        status={status.state}
        statusLabel={status.label}
        title={subjectText(request.course, request.certification, t)}
        subtitle={t('{0} · {1} · {2} · sent {3}', request.id, request.person, fmt.money(request.costEur, 'EUR'), fmt.date(request.sent))}
        actions={
          canDecide ? (
            <>
              <Button kind="out" onClick={() => openModal('no')} aria-label={t('Reject {0}', request.id)}>
                {t('Reject')}
              </Button>
              <Button onClick={() => openModal('ok')} aria-label={t('Approve {0}', request.id)}>
                {t('Approve')}
              </Button>
            </>
          ) : (
            <ButtonLink to={paths.training.approvals} kind="out">
              {t('Back to approvals')}
            </ButtonLink>
          )
        }
      />
      <DecisionNotice detail={detail} decision={decision} />
      <TwoColumns
        main={
          <>
            <Section title={t('Approval steps')}>
              <Steps items={steps} />
            </Section>
            <Section title={t('Approval brief')} actions={<Tag tone="ai">{t('AI')}</Tag>}>
              <Brief detail={detail} open={setPanel} />
            </Section>
            <Section title={t('Justification')}>
              {detail.justification === null ? (
                <EmptyState title={t('No results')} text={t('There is no more detail for this record in the sample data.')} />
              ) : (
                <figure className={styles.quote}>
                  <blockquote className={styles.quoteText}>{detail.justification}</blockquote>
                  <figcaption className={styles.small}>{t('From the request, sent {0}', fmt.date(request.sent))}</figcaption>
                </figure>
              )}
            </Section>
            <Section title={t('History')} note={t('The approvals file records the role that decided, not the person.')}>
              <History items={history} />
            </Section>
          </>
        }
        side={<DetailsCard detail={detail} />}
      />
      <Panels detail={detail} panel={panel} close={() => setPanel(null)} />
      <DecisionModals
        detail={detail}
        modal={modal}
        close={() => setModal(null)}
        busy={busy}
        problem={problem}
        approve={approve}
        reject={reject}
        reason={reason}
        setReason={(value) => {
          setReason(value)
          setTried(false)
        }}
        tried={tried}
      />
    </>
  )
}

export default function RequestDetail() {
  const { t } = useI18n()
  const { requestId = '' } = useParams()
  const detail = useTrainingRequestDetail(requestId)
  return (
    <Page title={t('Lighthouse · {0}', requestId)} width="wide">
      <AsyncContent
        resource={detail}
        skeleton={<DetailPageSkeleton />}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data === null}
        empty={<EmptyState title={t('Request not found')} text={t('No request has this ID.')} />}
      >
        {(data) => (data ? <DetailContent loaded={data} reload={detail.reload} /> : null)}
      </AsyncContent>
    </Page>
  )
}
