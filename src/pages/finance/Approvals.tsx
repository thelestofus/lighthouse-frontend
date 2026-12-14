import { Fragment, useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl } from '../../components/DataTable'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Tabs } from '../../components/Tabs/Tabs'
import { paths } from '../../app/paths'
import { useFinanceApprovals } from '../../hooks/useFinanceApprovals'
import { useI18n } from '../../i18n/useI18n'
import { textSortValue } from '../../lib/sort'
import type { ReportId } from '../../services/types/analytics'
import type { FinanceApprovals, FinanceInbox, FinanceRow } from '../../services/types/finance'
import styles from './Approvals.module.css'

type ApprovalsTab = 'requests' | 'analytics'

const REPORTS: readonly ReportId[] = ['finance_spend', 'requests_pipeline']

function Stage({ name, count }: { name: string; count: string }) {
  return (
    <li className={styles.stage}>
      <span className={styles.stageName}>{name}</span>
      <b className={styles.stageCount}>{count}</b>
    </li>
  )
}

function InboxEmpty({ inbox }: { inbox: FinanceInbox }) {
  const { t, fmt } = useI18n()
  const { paidWithManagers, paidWithTraining } = inbox
  const stages = [
    { name: t('Managers'), count: paidWithManagers === null ? t('missing') : t('{0} paid', paidWithManagers) },
    { name: t('Training'), count: paidWithTraining === null ? t('missing') : t('{0} paid', paidWithTraining) },
    { name: t('Finance'), count: fmt.integer(inbox.waitingForFinance) },
  ]
  return (
    <div className={styles.inbox}>
      <span className={styles.inboxIcon}>
        <Icon name="inbox" size={26} strokeWidth={1.4} />
      </span>
      <div className={styles.inboxTitle}>{t('Nothing to decide')}</div>
      <div className={styles.inboxText}>
        {paidWithManagers !== null && paidWithTraining !== null ? t('{0} paid requests are with Training and {1} with Managers. Each one reaches Finance after Training approves it.', paidWithTraining, paidWithManagers) : t('Each paid request reaches Finance after Training approves it.')}
      </div>
      <ul aria-label={t('Where paid requests are now')} className={styles.stages}>
        {stages.map((stage, index) => (
          <Fragment key={stage.name}>
            {index > 0 && (
              <li aria-hidden="true" className={styles.separator}>
                <Icon name="chevronRight" size={16} strokeWidth={1.6} />
              </li>
            )}
            <Stage name={stage.name} count={stage.count} />
          </Fragment>
        ))}
      </ul>
    </div>
  )
}

function RequestsTable({ rows, caption }: { rows: readonly FinanceRow[]; caption: string }) {
  const { t, fmt } = useI18n()
  const columns: Column<FinanceRow>[] = [
    { id: 'req', label: t('Request'), width: 8, sortValue: (r) => textSortValue(r.id), render: (r) => <CellLink to={paths.finance.approval(r.id)}>{r.id}</CellLink> },
    {
      id: 'name',
      label: t('Person'),
      width: 18,
      numeric: true,
      sortValue: (r) => textSortValue(r.person),
      render: (r) => (
        <>
          {r.person}
          <CellSub>{r.businessUnit}</CellSub>
        </>
      ),
    },
    {
      id: 'course',
      label: t('Course or certification'),
      width: 33,
      sortValue: (r) => textSortValue(r.course),
      render: (r) => (
        <span className={styles.course}>
          <RequestSubject title={r.course} certification={r.certification} />
        </span>
      ),
    },
    { id: 'cost', label: t('Cost'), width: 8, align: 'right', numeric: true, sortValue: (r) => r.cost.amount, render: (r) => fmt.money(r.cost.amount, r.cost.currency) },
    { id: 'reached', label: t('Reached Finance'), width: 13, numeric: true, sortValue: (r) => r.reachedFinance ?? '', render: (r) => <CellMuted>{fmt.date(r.reachedFinance ?? '')}</CellMuted> },
    { id: 'decided', label: t('Decided'), width: 10, numeric: true, sortValue: (r) => r.decided ?? '', render: (r) => fmt.date(r.decided ?? '') },
    { id: 'status', label: t('Decision'), width: 10, sortValue: (r) => textSortValue(r.decision), render: (r) => <StateBadge state={r.decision} /> },
  ]
  const table = useTableState(rows, {
    columns,
    searchKeys: ['person', 'course', 'id'],
    filters: [{ id: 'bu', value: (r) => r.businessUnit }],
    sortKey: 'req',
  })
  const units = [...new Set(rows.map((r) => r.businessUnit))].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
  const filters: FilterControl[] = [
    { id: 'bu', label: t('Business unit'), allLabel: t('All business units'), minWidth: 210, options: units.map((unit) => ({ value: unit, label: unit })) },
  ]
  return <DataTable table={table} columns={columns} filters={filters} minWidth={980} fixedLayout caption={caption} searchPlaceholder={t('Search people, courses or request ids')} rowTarget={(r) => ({ href: paths.finance.approval(r.id) })} />
}

function useHeading(data: FinanceApprovals): string {
  const { t, fmt } = useI18n()
  const total = fmt.money(data.decidedTotal.amount, data.decidedTotal.currency)
  const dates = data.decidedDates.map((date) => fmt.date(date))
  if (data.pending.length > 0) return t('{0} paid requests wait for Finance.', data.pending.length)
  if (data.decidedApproved === 0) return t('Nothing waits for Finance today.')
  return t('Nothing waits for Finance today. {0} paid requests were approved on {1}, {2} in total.', data.decidedApproved, dates[0] ?? '', total)
}

function RequestSections({ data }: { data: FinanceApprovals }) {
  const { t } = useI18n()
  return (
    <Stack gap={36}>
      <Section title={t('To decide')}>
        {data.pending.length > 0 ? <RequestsTable rows={data.pending} caption={t('Paid requests waiting for Finance')} /> : <InboxEmpty inbox={data.inbox} />}
      </Section>
      <Section title={t('Decided')} note={t('{0} paid requests with a Finance decision', data.rows.length)}>
        <RequestsTable rows={data.rows} caption={t('Paid requests decided by Finance')} />
      </Section>
    </Stack>
  )
}

function ApprovalsContent({ data }: { data: FinanceApprovals }) {
  const { t } = useI18n()
  const heading = useHeading(data)
  const [tab, setTab] = useState<ApprovalsTab>('requests')
  return (
    <>
      <PageHeader title={t('Approvals')} subtitle={heading} />
      <Stack gap={24}>
        <Tabs items={[{ key: 'requests', label: t('Requests') }, { key: 'analytics', label: t('Analytics') }]} active={tab} onSelect={(key) => setTab(key === 'analytics' ? 'analytics' : 'requests')} />
        {tab === 'requests' ? <RequestSections data={data} /> : <ReportsTab ids={REPORTS} />}
      </Stack>
    </>
  )
}

export default function Approvals() {
  const { t } = useI18n()
  const approvals = useFinanceApprovals()
  return (
    <Page title={t('Lighthouse · Approvals')} width="wide">
      <AsyncContent resource={approvals} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <ApprovalsContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
