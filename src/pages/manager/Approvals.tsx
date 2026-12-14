import { useMemo, useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column, TableFilter } from '../../components/DataTable'
import { Icon } from '../../components/Icon/Icon'
import { PageHeader } from '../../components/Layout/PageHeader'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { Page } from '../../components/Page/Page'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useApprovals } from '../../hooks/useApprovals'
import { useDocumentDownload } from '../../hooks/useDocumentDownload'
import { useReviewer } from '../../hooks/useReviewer'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { textSortValue } from '../../lib/sort'
import type { ReportId } from '../../services/types/analytics'
import type { ApprovalBucket, ApprovalRow, Approvals as ApprovalsData, EvidenceDocument } from '../../services/types/manager'
import { EvidenceModal } from './EvidenceModal'
import { sourceText } from './managerText'
import styles from './Approvals.module.css'

type Tab = ApprovalBucket | 'all' | 'analytics'

const REPORTS: readonly ReportId[] = ['requests_pipeline']

const STATUS_RANK: Record<string, number> = { 'Waiting for you': 1, 'Waiting for Training': 2, 'Waiting for Finance': 3, Approved: 4, 'Rejected by Manager': 5, 'Rejected by Training': 6, 'Rejected by Finance': 7 }
const STATUSES = ['Waiting for you', 'Waiting for Training', 'Approved', 'Rejected by Training']
const FILTERS: readonly TableFilter<ApprovalRow>[] = [
  { id: 'status', value: (row) => row.status },
  { id: 'type', value: (row) => row.type },
  { id: 'cost', value: (row) => String(row.cost.amount) },
]

function TabBar({ data, tab, onSelect }: { data: ApprovalsData; tab: Tab; onSelect: (tab: Tab) => void }) {
  const { t } = useI18n()
  const items: { key: Tab; label: string; count?: number }[] = [
    { key: 'wait', label: t('Waiting for you'), count: data.waiting },
    { key: 'done', label: t('Decided'), count: data.decided },
    { key: 'all', label: t('All'), count: data.rows.length },
    { key: 'analytics', label: t('Analytics') },
  ]
  return (
    <div role="group" aria-label={t('Show requests')} className={styles.tabs}>
      {items.map((item) => {
        const on = tab === item.key
        return (
          <button key={item.key} type="button" aria-pressed={on} className={cx(on ? styles.tabOn : cx('quiet', styles.tabOff), styles.tab)} onClick={() => onSelect(item.key)}>
            {item.label}
            {item.count !== undefined && <span className={cx(styles.count, on ? styles.countOn : styles.countOff)}>{item.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

function StatusCell({ row }: { row: ApprovalRow }) {
  const { t, fmt } = useI18n()
  const decision = row.lastDecision
  let step = ''
  if (row.waitingDays !== null) step = t('For {0} days', row.waitingDays)
  else if (decision) step = t(`${decision.by} ${decision.outcome} {0}`, fmt.date(decision.date))
  return (
    <>
      <StateBadge state={row.state} label={t(row.status)} />
      <CellSub>{step}</CellSub>
    </>
  )
}

function ApprovalsTable({ rows, manager, onOpen }: { rows: ApprovalRow[]; manager: string; onOpen: (document: EvidenceDocument) => void }) {
  const { t, fmt } = useI18n()
  const columns: Column<ApprovalRow>[] = useMemo(
    () => [
      {
        id: 'req',
        label: t('Request'),
        width: 10,
        sortValue: (row) => textSortValue(row.id),
        render: (row) => (
          <>
            <CellLink to={paths.manager.approval(row.id)}>{row.id}</CellLink>
            <CellSub>{t(row.type)}</CellSub>
          </>
        ),
      },
      { id: 'name', label: t('Person'), width: 15, sortValue: (row) => textSortValue(row.person), render: (row) => row.person },
      {
        id: 'course',
        label: t('Course or certification'),
        width: 30,
        sortValue: (row) => textSortValue(row.subject),
        render: (row) => (
          <>
            <RequestSubject title={row.subject} certification={row.certification} />
            <CellSub>{row.renews ? t('{0} · renews {1}', row.provider, row.renews) : sourceText(row.provider, row.durationHours, t, fmt)}</CellSub>
          </>
        ),
      },
      { id: 'sent', label: t('Sent'), width: 11, numeric: true, sortValue: (row) => Number(row.sent.replaceAll('-', '')), render: (row) => fmt.date(row.sent) },
      { id: 'status', label: t('Status'), width: 16, sortValue: (row) => STATUS_RANK[row.status] ?? 9, render: (row) => <StatusCell row={row} /> },
      { id: 'cost', label: t('Cost'), width: 8, align: 'right', numeric: true, sortValue: (row) => row.cost.amount, render: (row) => fmt.money(row.cost.amount, row.cost.currency) },
      {
        id: 'evidence',
        label: t('Evidence'),
        width: 10,
        sortable: false,
        render: (row) => {
          const document = row.document
          if (!document) return <CellMuted>{t('None')}</CellMuted>
          return (
            <Button kind="out" size="sm" onClick={() => onOpen(document)} aria-label={t('View {0}', document.fileName)}>
              <Icon name="eye" strokeWidth={1.6} />
              {t('View PDF')}
            </Button>
          )
        },
      },
    ],
    [t, fmt, onOpen],
  )
  const table = useTableState(rows, { columns, searchKeys: ['person', 'subject', 'id'], filters: FILTERS, sortKey: 'sent' })
  const costs = [...new Set(rows.map((row) => row.cost.amount))].sort((a, b) => a - b)
  const otherStatuses = [...new Set(rows.map((row) => row.status))].filter((status) => !STATUSES.includes(status)).sort((a, b) => (STATUS_RANK[a] ?? 9) - (STATUS_RANK[b] ?? 9))
  return (
    <DataTable
      table={table}
      columns={columns}
      rowTarget={(row) => ({ href: paths.manager.approval(row.id) })}
      minWidth={980}
      caption={t('Requests from the direct reports of {0}', manager)}
      searchPlaceholder={t('Search people, courses or requests')}
      filters={[
        { id: 'status', label: t('Status'), allLabel: t('All statuses'), minWidth: 200, options: [...STATUSES, ...otherStatuses].map((status) => ({ value: status, label: t(status) })) },
        { id: 'type', label: t('Type'), allLabel: t('All types'), options: ['Course', 'Certification'].map((type) => ({ value: type, label: t(type) })) },
        { id: 'cost', label: t('Cost'), allLabel: t('Any cost'), options: costs.map((cost) => ({ value: String(cost), label: fmt.money(cost, 'EUR') })) },
      ]}
    />
  )
}

function ApprovalsContent({ data }: { data: ApprovalsData }) {
  const { t, fmt } = useI18n()
  const [tab, setTab] = useState<Tab>('wait')
  const [document, setDocument] = useState<EvidenceDocument | null>(null)
  const { download, notice } = useDocumentDownload()
  const manager = useReviewer(data.manager)
  const rows = data.rows.filter((row) => tab === 'all' || row.bucket === tab)
  const requester = data.rows.find((row) => row.document?.kind === 'certificate' && row.document === document)
  const intro =
    document?.kind === 'certificate' && requester
      ? t('Attached to {0}. {1} asks for {2} to renew this certificate, which expires on {3}.', requester.id, requester.person, fmt.money(requester.cost.amount, requester.cost.currency), fmt.date(document.expires))
      : undefined
  return (
    <>
      <PageHeader
        title={t('Approvals')}
        subtitle={t(
          '{0} requests wait for you, the oldest since {1}. {2} more from the team are past the Manager step.',
          data.waiting,
          data.oldestWaitingSince ? fmt.date(data.oldestWaitingSince) : '',
          data.decided,
        )}
      />
      <section aria-label={t('Requests')} className={styles.section}>
        <TabBar data={data} tab={tab} onSelect={setTab} />
        {tab === 'analytics' ? <ReportsTab ids={REPORTS} /> : <ApprovalsTable key={tab} rows={rows} manager={manager} onOpen={setDocument} />}
      </section>
      <EvidenceModal document={document} intro={intro} onDownload={download} onClose={() => setDocument(null)} />
      {notice}
    </>
  )
}

export default function Approvals() {
  const { t } = useI18n()
  const approvals = useApprovals()
  return (
    <Page title={t('Lighthouse · Approvals')} width="wide">
      <AsyncContent resource={approvals} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <ApprovalsContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
