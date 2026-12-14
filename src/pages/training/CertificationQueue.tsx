import { useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { CellLink, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl, TableFilter } from '../../components/DataTable'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Lines } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Tabs } from '../../components/Tabs/Tabs'
import { useCertificationQueue } from '../../hooks/useCertificationQueue'
import { useI18n } from '../../i18n/useI18n'
import type { ReportId } from '../../services/types/analytics'
import type { CertificateRow, CertificationQueue as Queue } from '../../services/types/training-admin'
import styles from './CertificationQueue.module.css'

type Tab = 'pending' | 'validated' | 'all' | 'analytics'
type Translate = ReturnType<typeof useI18n>['t']

const COMPLIANCE_RANK = { 'Non-Compliant': 0, 'At Risk': 1, Compliant: 2, 'Not counted': 3 } as const

const FILTERS: readonly TableFilter<CertificateRow>[] = [
  { id: 'compliance', value: (row) => row.compliance },
  { id: 'roleRelevant', value: (row) => (row.roleRelevant ? 'Yes' : 'No') },
  { id: 'expiry', value: (row) => row.expiryBucket },
]

const REPORTS: readonly ReportId[] = ['certifications']

const dateKey = (iso: string): number => Number(iso.replaceAll('-', ''))

function expiryText(row: CertificateRow, t: Translate): string {
  if (row.daysToExpiry < 0) return t('Expired {0} days ago', -row.daysToExpiry)
  return t('In {0} days', row.daysToExpiry)
}

function noteText(row: CertificateRow, t: Translate): string {
  if (row.note === 'counts') return t('Counts in compliance')
  if (row.note === 'notRelevant') return t('Not role relevant')
  return t(`${row.effect} once validated`)
}

function ComplianceCell({ row }: { row: CertificateRow }) {
  const { t } = useI18n()
  return (
    <>
      {row.compliance === 'Not counted' ? <StateBadge state="Not Applicable" label={t('Not counted')} /> : <StateBadge state={row.compliance} />}
      <CellSub>{noteText(row, t)}</CellSub>
    </>
  )
}

function useColumns(): Column<CertificateRow>[] {
  const { t, fmt } = useI18n()
  return [
    {
      id: 'person',
      label: t('Person'),
      render: (row) => (
        <>
          <CellLink to={paths.training.certification(row.id)}>{row.person}</CellLink>
          <CellSub>{row.id}</CellSub>
        </>
      ),
      sortValue: (row) => row.person.toLowerCase(),
    },
    {
      id: 'cert',
      label: t('Certificate'),
      render: (row) => (
        <>
          {row.certificate}
          <CellSub>{row.issuer}</CellSub>
        </>
      ),
      sortValue: (row) => row.certificate.toLowerCase(),
    },
    { id: 'obtained', label: t('Obtained'), numeric: true, render: (row) => fmt.date(row.obtained), sortValue: (row) => dateKey(row.obtained) },
    {
      id: 'exp',
      label: t('Expires'),
      numeric: true,
      render: (row) => (
        <>
          {fmt.date(row.expires)}
          <CellSub>{expiryText(row, t)}</CellSub>
        </>
      ),
      sortValue: (row) => dateKey(row.expires),
    },
    { id: 'rel', label: t('Role relevant'), render: (row) => t(row.roleRelevant ? 'Yes' : 'No'), sortValue: (row) => (row.roleRelevant ? 'yes' : 'no') },
    {
      id: 'vstate',
      label: t('Validation'),
      render: (row) => (row.validation === 'Validated' ? <StateBadge state="Approved" label={t('Validated')} /> : <StateBadge state="Pending" label={t('Pending validation')} />),
      sortValue: (row) => (row.validation === 'Validated' ? 'validated' : 'pending validation'),
    },
    { id: 'comp', label: t('Compliance'), render: (row) => <ComplianceCell row={row} />, sortValue: (row) => COMPLIANCE_RANK[row.compliance] },
  ]
}

function useFilterControls(): FilterControl[] {
  const { t } = useI18n()
  return [
    {
      id: 'compliance',
      label: t('Compliance'),
      allLabel: t('Any compliance'),
      options: (['Non-Compliant', 'At Risk', 'Compliant', 'Not counted'] as const).map((value) => ({ value, label: t(value) })),
    },
    {
      id: 'roleRelevant',
      label: t('Role relevant'),
      allLabel: t('Relevant or not'),
      options: [
        { value: 'Yes', label: t('Role relevant') },
        { value: 'No', label: t('Not role relevant') },
      ],
    },
    {
      id: 'expiry',
      label: t('Expiry'),
      allLabel: t('Any expiry'),
      options: [
        { value: 'Expired', label: t('Expired') },
        { value: 'Within 60 days', label: t('Expires within 60 days') },
        { value: 'Later', label: t('Expires later') },
      ],
    },
  ]
}

function CountedPanel({ queue, open, close, showCounted }: { queue: Queue; open: boolean; close: () => void; showCounted: () => void }) {
  const { t, fmt } = useI18n()
  const { counts } = queue
  return (
    <Drawer open={open} onClose={close} title={t('Certificates that count')}>
      <EvidencePanel
        big={t('{0} obligations', counts.counted)}
        how={t(
          'One per validated, role-relevant certificate of an active employee. Compliant before the 60-day window, At Risk inside it including the expiry day, Non-Compliant after expiry. Pending or irrelevant certificates never count.',
        )}
        extra={
          <>
            <Lines
              items={[
                { label: <StateBadge state="Non-Compliant" />, value: counts.nonCompliant },
                { label: <StateBadge state="At Risk" />, value: counts.atRisk },
                { label: <StateBadge state="Compliant" />, value: counts.compliant },
                { label: t('Not counted, pending validation'), value: counts.notCountedPending },
                { label: t('Not counted, not role relevant'), value: counts.notCountedNotRelevant },
              ]}
            />
            <div>
              <Button kind="out" size="sm" onClick={showCounted}>
                {t('Show them in the table')}
              </Button>
            </div>
          </>
        }
        source={[t('Certifications.csv, {0} rows · certification window {1} days · reference date {2}', counts.all, queue.windowDays, fmt.date(queue.referenceDate))]}
      />
    </Drawer>
  )
}

function QueueContent({ queue }: { queue: Queue }) {
  const { t, tr } = useI18n()
  const [tab, setTab] = useState<Tab>(queue.initial.tab)
  const [panel, setPanel] = useState(false)
  const columns = useColumns()
  const filters = useFilterControls()
  const rows = tab === 'all' ? queue.rows : queue.rows.filter((row) => row.validation === (tab === 'pending' ? 'Pending' : 'Validated'))
  const table = useTableState(rows, {
    columns,
    searchKeys: ['person', 'id', 'certificate', 'issuer'],
    filters: FILTERS,
    sortKey: queue.initial.sort.key,
    direction: queue.initial.sort.direction,
    pageSize: queue.initial.pageSize,
    pageSizes: [10, 25, 50],
    foldSearch: true,
  })
  const { counts } = queue

  const showCounted = () => {
    setTab('validated')
    table.clearAll()
    table.setFilter('roleRelevant', 'Yes')
    setPanel(false)
  }

  return (
    <>
      <PageHeader
        title={t('Certifications')}
        subtitle={tr('{0} wait for validation. {1} validated, role-relevant certificates count in compliance today.', counts.pending, <NumButton onClick={() => setPanel(true)}>{counts.counted}</NumButton>)}
      />
      <div className={styles.stack}>
        <Tabs
          items={[
            { key: 'pending', label: t('Pending validation ({0})', counts.pending) },
            { key: 'validated', label: t('Validated ({0})', counts.validated) },
            { key: 'all', label: t('All ({0})', counts.all) },
            { key: 'analytics', label: t('Analytics') },
          ]}
          active={tab}
          onSelect={(key) => setTab(key as Tab)}
        />
        {tab === 'analytics' ? (
          <ReportsTab ids={REPORTS} />
        ) : (
          <DataTable
            table={table}
            columns={columns}
            rowTarget={(row) => ({ href: paths.training.certification(row.id) })}
            caption={t('Certifications')}
            searchPlaceholder={t('Search people, certificate IDs or issuers')}
            filters={filters}
            wideSuggestions
          />
        )}
      </div>
      <CountedPanel queue={queue} open={panel} close={() => setPanel(false)} showCounted={showCounted} />
    </>
  )
}

export default function CertificationQueue() {
  const { t } = useI18n()
  const queue = useCertificationQueue()
  return (
    <Page title={t('Lighthouse · Certifications')} width="wide">
      <AsyncContent resource={queue} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <QueueContent queue={data} />}
      </AsyncContent>
    </Page>
  )
}
