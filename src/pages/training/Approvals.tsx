import { useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl } from '../../components/DataTable'
import { PageHeader } from '../../components/Layout/PageHeader'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { Page } from '../../components/Page/Page'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useTrainingApprovals } from '../../hooks/useTrainingApprovals'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import type { ReportId } from '../../services/types/analytics'
import type { TrainingApprovalRow, TrainingApprovals } from '../../services/types/training-admin'
import styles from './Approvals.module.css'

type Tab = 'wait' | 'all' | 'analytics'
type Translate = ReturnType<typeof useI18n>['t']

const SEARCH_KEYS = ['person', 'course', 'id'] as const
const REPORTS: readonly ReportId[] = ['requests_pipeline']

const dateKey = (iso: string): number => Number(iso.replaceAll('-', ''))

function useColumns(): Column<TrainingApprovalRow>[] {
  const { t, fmt } = useI18n()
  return [
    { id: 'req', label: t('Request'), width: 8, render: (row) => <CellLink to={paths.training.approval(row.id)}>{row.id}</CellLink>, sortValue: (row) => row.id.toLowerCase() },
    {
      id: 'name',
      label: t('Person'),
      width: 16,
      numeric: true,
      render: (row) => (
        <>
          {row.person}
          <CellSub>{row.businessUnit}</CellSub>
        </>
      ),
      sortValue: (row) => row.person.toLowerCase(),
    },
    {
      id: 'course',
      label: t('Course or certification'),
      width: 29,
      render: (row) => (
        <span className={styles.course}>
          <RequestSubject title={row.course} certification={row.certification} certificationPath={paths.training.certification} />
        </span>
      ),
      sortValue: (row) => row.course.toLowerCase(),
    },
    { id: 'cost', label: t('Cost'), width: 7, align: 'right', numeric: true, render: (row) => fmt.money(row.costEur, 'EUR'), sortValue: (row) => row.costEur },
    { id: 'sent', label: t('Sent'), width: 9, numeric: true, render: (row) => <CellMuted>{fmt.date(row.sent)}</CellMuted>, sortValue: (row) => dateKey(row.sent) },
    {
      id: 'since',
      label: t('Waiting since'),
      width: 11,
      render: (row) => (
        <>
          <span className={styles.tabular}>{row.waitingSince ? fmt.date(row.waitingSince) : '—'}</span>
          <CellSub>{row.waitingDays === null ? '' : t('{0} days', row.waitingDays)}</CellSub>
        </>
      ),
      sortValue: (row) => (row.waitingSince ? dateKey(row.waitingSince) : null),
    },
    { id: 'status', label: t('Status'), width: 20, render: (row) => <StatusCell row={row} />, sortValue: (row) => statusRank(row.status) },
  ]
}

const STATUS_ORDER: readonly string[] = ['Waiting for Manager', 'Waiting for Training', 'Waiting for Finance', 'Approved', 'Rejected by Manager', 'Rejected by Training', 'Rejected by Finance']

function statusRank(status: string): number {
  return STATUS_ORDER.indexOf(status)
}

function nextStepText(row: TrainingApprovalRow, t: Translate, date: (iso: string) => string): string {
  return row.next.closedOn ? t('Closed {0}', date(row.next.closedOn)) : t(row.next.key)
}

function StatusCell({ row }: { row: TrainingApprovalRow }) {
  const { t, fmt } = useI18n()
  return (
    <>
      <StateBadge state={row.stateKey} label={t(row.status)} />
      <CellSub>{nextStepText(row, t, fmt.date)}</CellSub>
    </>
  )
}

function useFilters(data: TrainingApprovals, includeStatus: boolean, units: string[]): FilterControl[] {
  const { t } = useI18n()
  const cost: FilterControl = { id: 'kind', label: t('Cost'), allLabel: t('Free and paid'), options: [{ value: 'Free', label: t('Free') }, { value: 'Paid', label: t('Paid') }], minWidth: 170 }
  const unit: FilterControl = { id: 'bu', label: t('Business unit'), allLabel: t('All business units'), options: units.map((value) => ({ value, label: value })), minWidth: 210 }
  const status: FilterControl = { id: 'status', label: t('Status'), allLabel: t('All statuses'), options: data.statuses.map((value) => ({ value, label: t(value) })), minWidth: 210 }
  return includeStatus ? [status, cost, unit] : [cost, unit]
}

interface RequestsTableProps {
  data: TrainingApprovals
  rows: TrainingApprovalRow[]
  units: string[]
  includeStatus: boolean
  sortKey: string
  caption: string
}

function RequestsTable({ data, rows, units, includeStatus, sortKey, caption }: RequestsTableProps) {
  const { t } = useI18n()
  const columns = useColumns()
  const filters = useFilters(data, includeStatus, units)
  const table = useTableState(rows, {
    columns,
    searchKeys: SEARCH_KEYS,
    filters: [
      { id: 'status', value: (row) => row.status },
      { id: 'kind', value: (row) => row.kind },
      { id: 'bu', value: (row) => row.businessUnit },
    ],
    sortKey,
    pageSize: data.initial.pageSize,
  })
  return <DataTable table={table} columns={columns} minWidth={1000} fixedLayout caption={caption} searchPlaceholder={t('Search people, courses or request ids')} filters={filters} rowTarget={(row) => ({ href: paths.training.approval(row.id) })} />
}

function Tabs({ tab, data, onSelect }: { tab: Tab; data: TrainingApprovals; onSelect: (tab: Tab) => void }) {
  const { t } = useI18n()
  const items: { key: Tab; label: string; count?: number }[] = [
    { key: 'wait', label: t('Waiting for Training'), count: data.waitingCount },
    { key: 'all', label: t('All requests'), count: data.rows.length },
    { key: 'analytics', label: t('Analytics') },
  ]
  return (
    <div role="group" aria-label={t('Show requests')} className={styles.tabbar}>
      {items.map((item) => (
        <button key={item.key} type="button" aria-current={item.key === tab ? 'true' : undefined} className={cx(item.key === tab ? 'main' : 'quiet', styles.tab, item.key === tab && styles.tabActive)} onClick={() => onSelect(item.key)}>
          {item.label}
          {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
        </button>
      ))}
    </div>
  )
}

function ApprovalsContent({ data }: { data: TrainingApprovals }) {
  const { t, fmt } = useI18n()
  const [tab, setTab] = useState<Tab>(data.initial.tab)
  return (
    <>
      <PageHeader
        title={t('Approvals')}
        subtitle={t('{0} requests wait for Training since {1}. The {2} paid ones then go to Finance.', data.waitingCount, fmt.date(data.oldestWaitingSince ?? ''), data.waitingPaidCount)}
      />
      <div className={styles.tables}>
        <Tabs tab={tab} data={data} onSelect={setTab} />
        {tab === 'wait' && <RequestsTable key="wait" data={data} rows={data.waiting} units={data.businessUnits.waiting} includeStatus={false} sortKey="since" caption={t('Requests waiting for Training')} />}
        {tab === 'all' && <RequestsTable key="all" data={data} rows={data.rows} units={data.businessUnits.all} includeStatus sortKey="req" caption={t('All requests')} />}
        {tab === 'analytics' && <ReportsTab ids={REPORTS} />}
      </div>
    </>
  )
}

export default function Approvals() {
  const { t } = useI18n()
  const approvals = useTrainingApprovals()
  return (
    <Page title={t('Lighthouse · Approvals')} width="wide">
      <AsyncContent resource={approvals} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <ApprovalsContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
