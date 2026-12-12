import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { History } from '../../components/Flow/History'
import type { HistoryItem } from '../../components/Flow/History'
import { Steps } from '../../components/Flow/Steps'
import { Facts, Lines, Muted, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import type { FactItem } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { Toast } from '../../components/Toast/Toast'
import { useFinanceDecision } from '../../hooks/useFinanceDecision'
import { useFinanceRequestDetail } from '../../hooks/useFinanceRequestDetail'
import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { FinanceDecisionKind, FinanceRequestDetail, FinanceRequestRecord, FinanceRow } from '../../services/types/finance'
import { DecisionModals } from './DecisionModals'
import styles from './RequestDetail.module.css'

const DECISION_LINES = { Finance: 'Approved by Finance', Training: 'Approved by Training', Manager: 'Approved by the Manager' } as const
const REJECTION_LINES = { Finance: 'Rejected by Finance', Training: 'Rejected by Training', Manager: 'Rejected by the Manager' } as const

function ApprovalSteps({ record }: { record: FinanceRequestRecord }) {
  const { t, fmt } = useI18n()
  const who = (step: FinanceRequestRecord['steps'][number]) => {
    if (step.date === null) return ''
    return step.status === 'no' ? t('Rejected {0}', fmt.date(step.date)) : t('Approved {0}', fmt.date(step.date))
  }
  return <Steps items={record.steps.map((step) => ({ name: t(step.role), state: step.status ?? 'done', who: who(step) }))} />
}

function CostLines({ row, record, onOpenPrice }: { row: FinanceRow; record: FinanceRequestRecord; onOpenPrice: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Lines
      items={[
        { label: t('Requested amount'), value: fmt.money(row.cost.amount, row.cost.currency) },
        { label: t('Catalogue price'), value: record.catalogueCost && record.priceEvidence ? <NumButton onClick={onOpenPrice}>{fmt.money(record.catalogueCost.amount, record.catalogueCost.currency)}</NumButton> : <Muted size={16}>{t('missing')}</Muted> },
        { label: t('Currency'), value: row.cost.currency },
        { label: t('Duration'), value: record.durationHours === null ? t('missing') : fmt.duration(record.durationHours) },
      ]}
    />
  )
}

function Justification({ record }: { record: FinanceRequestRecord }) {
  const { t, fmt } = useI18n()
  return (
    <figure className={styles.quote}>
      <blockquote className={styles.quoteText}>{record.justification}</blockquote>
      <figcaption className={styles.quoteCaption}>{t('From the request, sent {0}', fmt.date(record.sent))}</figcaption>
    </figure>
  )
}

function historyItems(row: FinanceRow, record: FinanceRequestRecord, t: (key: string) => string, date: (iso: string) => string): HistoryItem[] {
  const decided = record.steps.filter((step) => step.date !== null && (step.status ?? 'done') !== 'now' && step.status !== 'locked' && step.status !== 'skip')
  const decisions = [...decided].reverse().map((step) => {
    const rejected = step.status === 'no'
    return {
      when: date(step.date ?? ''),
      who: step.approvalRef ? `${t(step.role)} · ${step.approvalRef}` : t(step.role),
      what: t(rejected ? REJECTION_LINES[step.role] : DECISION_LINES[step.role]),
      state: rejected ? ('Rejected' as const) : ('Approved' as const),
    }
  })
  return [...decisions, { when: date(record.sent), who: row.person, what: t('Request sent'), state: 'Not Started', sent: true }]
}

function DetailMain({ row, record, onOpenPrice }: { row: FinanceRow; record: FinanceRequestRecord; onOpenPrice: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <>
      <Section title={t('Approval steps')}>
        <ApprovalSteps record={record} />
      </Section>
      <Section title={t('Cost and duration')}>
        <CostLines row={row} record={record} onOpenPrice={onOpenPrice} />
      </Section>
      <Section title={t('Justification')}>
        <Justification record={record} />
      </Section>
      <Section title={t('History')} note={t('The approvals file records the role that decided, not the person.')}>
        <History items={historyItems(row, record, t, fmt.date)} />
      </Section>
    </>
  )
}

function MissingDetail() {
  const { t } = useI18n()
  return <EmptyState title={t('Nothing recorded for this request')} text={t('Lighthouse has no steps, justification or history for this request.')} />
}

function BudgetLine({ row, record }: { row: FinanceRow; record: FinanceRequestRecord | null }) {
  const { t, fmt } = useI18n()
  const items: FactItem[] = [{ label: t('Amount'), value: fmt.money(row.cost.amount, row.cost.currency) }]
  if (record) items.push({ label: t('Cost centre'), value: record.costCentre ?? <Muted size={16}>{t('missing')}</Muted> })
  items.push({ label: t('Business unit'), value: row.businessUnit })
  if (record) items.push({ label: t('Requested'), value: fmt.date(record.sent) })
  if (row.decided) items.push({ label: row.decision === 'Rejected' ? t('Rejected') : t('Approved'), value: fmt.date(row.decided) })
  return (
    <SideCard title={t('Budget line')}>
      <Facts items={items} />
      {record?.costCentre === null && <p className={styles.sideNote}>{t('The request file has no cost centre.')}</p>}
    </SideCard>
  )
}

function PricePanel({ row, record, open, onClose }: { row: FinanceRow; record: FinanceRequestRecord; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  const { priceEvidence, catalogueCost } = record
  if (!priceEvidence || !catalogueCost) return null
  return (
    <Drawer open={open} onClose={onClose} title={t('Catalogue price')}>
      <EvidencePanel
        big={fmt.money(catalogueCost.amount, catalogueCost.currency)}
        how={t('CostEUR of {0} in the catalogue. Request {1} asks {2}.', record.courseId, row.id, fmt.money(row.cost.amount, row.cost.currency))}
        source={[t('Training_Catalogue.csv, row {0}, {1}', priceEvidence.catalogueRow, record.courseId), t('Training_Requests.csv, row {0}, {1}', priceEvidence.requestRow, row.id)]}
      />
    </Drawer>
  )
}

function useSubtitle(row: FinanceRow): string {
  const { t, fmt } = useI18n()
  const cost = fmt.money(row.cost.amount, row.cost.currency)
  if (row.decision === 'Pending') return t('{0} · {1} · {2} · waiting for Finance since {3}', row.id, row.person, cost, fmt.date(row.reachedFinance ?? ''))
  if (row.decision === 'Rejected') return t('{0} · {1} · {2} · rejected by Finance on {3}', row.id, row.person, cost, fmt.date(row.decided ?? ''))
  return t('{0} · {1} · {2} · approved by Finance on {3}', row.id, row.person, cost, fmt.date(row.decided ?? ''))
}

function DetailContent({ view, onOpenPrice, reload }: { view: FinanceRequestDetail; onOpenPrice: () => void; reload: () => void }) {
  const { t } = useI18n()
  const { row, detail, target } = view
  const [modal, setModal] = useState<'approve' | 'reject' | null>(null)
  const [toast, setToast] = useState('')
  const decision = useFinanceDecision({ requestId: row.id, target, onChanged: reload })
  const subtitle = useSubtitle(row)
  const close = () => {
    setModal(null)
    decision.reset()
  }
  const submit = async (kind: FinanceDecisionKind, comment: string) => {
    if (!(await decision.submit(kind, comment))) return
    setModal(null)
    setToast(kind === 'APPROVE' ? t('{0} approved. {1} is notified.', row.id, row.person) : t('{0} rejected. {1} is notified.', row.id, row.person))
    reload()
  }
  return (
    <>
      <BackLink to={paths.finance.approvals}>{t('Approvals')}</BackLink>
      <PageHeader
        title={subjectText(row.course, row.certification, t)}
        status={row.decision}
        subtitle={subtitle}
        actions={
          target && (
            <>
              <Button kind="out" onClick={() => setModal('reject')}>{t('Reject')}</Button>
              <Button onClick={() => setModal('approve')}>{t('Approve')}</Button>
            </>
          )
        }
      />
      <TwoColumns
        main={detail ? <DetailMain row={row} record={detail} onOpenPrice={onOpenPrice} /> : <MissingDetail />}
        side={<BudgetLine row={row} record={detail} />}
      />
      <DecisionModals row={row} decidable={target !== null} modal={modal} busy={decision.busy} problem={decision.problem} onClose={close} onSubmit={submit} />
      <Toast open={toast !== ''} dismissible onClose={() => setToast('')}>
        {toast}
      </Toast>
    </>
  )
}

function NotFound() {
  const { t } = useI18n()
  return <EmptyState title={t('Request not found')} text={t('Finance has no decision for this request ID.')} />
}

export default function RequestDetail() {
  const { t } = useI18n()
  const { requestId = '' } = useParams()
  const resource = useFinanceRequestDetail(requestId)
  const [priceOpen, setPriceOpen] = useState(false)
  const view = resource.data

  return (
    <Page title={t('Lighthouse · {0}', requestId)} width="wide">
      <AsyncContent resource={resource} skeleton={<DetailPageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(data) => data === null} empty={<NotFound />}>
        {(data) => data && <DetailContent view={data} onOpenPrice={() => setPriceOpen(true)} reload={resource.reload} />}
      </AsyncContent>
      {view?.detail && <PricePanel row={view.row} record={view.detail} open={priceOpen} onClose={() => setPriceOpen(false)} />}
    </Page>
  )
}
