import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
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
import { useFinanceRequestDetail } from '../../hooks/useFinanceRequestDetail'
import { useI18n } from '../../i18n/useI18n'
import type { FinanceRequestDetail, FinanceRequestRecord, FinanceRow } from '../../services/types/finance'
import styles from './RequestDetail.module.css'

const DECISION_LINES = { Finance: 'Approved by Finance', Training: 'Approved by Training', Manager: 'Approved by the Manager' } as const

function ApprovalSteps({ record }: { record: FinanceRequestRecord }) {
  const { t, fmt } = useI18n()
  return <Steps items={record.steps.map((step) => ({ name: t(step.role), state: 'done', who: t('Approved {0}', fmt.date(step.date)) }))} />
}

function CostLines({ row, record, onOpenPrice }: { row: FinanceRow; record: FinanceRequestRecord; onOpenPrice: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Lines
      items={[
        { label: t('Requested amount'), value: fmt.money(row.cost.amount, row.cost.currency) },
        { label: t('Catalogue price'), value: <NumButton onClick={onOpenPrice}>{fmt.money(record.catalogueCost.amount, record.catalogueCost.currency)}</NumButton> },
        { label: t('Currency'), value: record.catalogueCost.currency },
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
  const decisions = [...record.steps].reverse().map((step) => ({ when: date(step.date), who: `${t(step.role)} · ${step.approvalRef}`, what: t(DECISION_LINES[step.role]), state: 'Approved' as const }))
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
  items.push({ label: t('Approved'), value: fmt.date(row.decided) })
  return (
    <SideCard title={t('Budget line')}>
      <Facts items={items} />
      {record?.costCentre === null && <p className={styles.sideNote}>{t('The request file has no cost centre.')}</p>}
    </SideCard>
  )
}

function PricePanel({ row, record, open, onClose }: { row: FinanceRow; record: FinanceRequestRecord; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  const { priceEvidence } = record
  return (
    <Drawer open={open} onClose={onClose} title={t('Catalogue price')}>
      <EvidencePanel
        big={fmt.money(record.catalogueCost.amount, record.catalogueCost.currency)}
        how={t('CostEUR of {0} in the catalogue. Request {1} asks {2}.', record.courseId, row.id, fmt.money(row.cost.amount, row.cost.currency))}
        source={[t('Training_Catalogue.csv, row {0}, {1}', priceEvidence.catalogueRow, record.courseId), t('Training_Requests.csv, row {0}, {1}', priceEvidence.requestRow, row.id)]}
      />
    </Drawer>
  )
}

function DetailContent({ view, onOpenPrice }: { view: FinanceRequestDetail; onOpenPrice: () => void }) {
  const { t, fmt } = useI18n()
  const { row, detail } = view
  return (
    <>
      <BackLink to={paths.finance.approvals}>{t('Approvals')}</BackLink>
      <PageHeader
        title={row.course}
        status={row.decision}
        subtitle={t('{0} · {1} · {2} · approved by Finance on {3}', row.id, row.person, fmt.money(row.cost.amount, row.cost.currency), fmt.date(row.decided))}
      />
      <TwoColumns
        main={detail ? <DetailMain row={row} record={detail} onOpenPrice={onOpenPrice} /> : <MissingDetail />}
        side={<BudgetLine row={row} record={detail} />}
      />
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
        {(data) => data && <DetailContent view={data} onOpenPrice={() => setPriceOpen(true)} />}
      </AsyncContent>
      {view?.detail && <PricePanel row={view.row} record={view.detail} open={priceOpen} onClose={() => setPriceOpen(false)} />}
    </Page>
  )
}
