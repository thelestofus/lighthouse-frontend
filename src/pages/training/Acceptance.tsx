import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { CellLink, CellMuted, CellStrong, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl } from '../../components/DataTable'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton, TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { paths } from '../../app/paths'
import { useAcceptance } from '../../hooks/useAcceptance'
import { useI18n } from '../../i18n/useI18n'
import { textSortValue } from '../../lib/sort'
import { summarizeCases } from '../../services/acceptance'
import type { AcceptanceCase, AcceptanceData } from '../../services/types/training-ops'
import { NotExecuted } from './NotExecuted'
import { ReportModal } from './acceptance/ReportModal'

function AcceptanceSkeleton() {
  return (
    <Skeleton>
      <Stack gap={36}>
        <PageHeaderSkeleton />
        <TablePageSkeleton />
      </Stack>
    </Skeleton>
  )
}

const ROLES = ['Employee', 'Manager', 'Training', 'Finance']
const RESULTS = ['Passed', 'Failed', 'Not executed']

function AcceptanceContent({ data }: { data: AcceptanceData }) {
  const { t, fmt } = useI18n()
  const [reportOpen, setReportOpen] = useState(false)
  const summary = summarizeCases(data.cases)
  const roleText = (c: AcceptanceCase) => (c.roles.length === ROLES.length ? t('All roles') : c.roles.map((r) => t(r)).join(', '))
  const columns: Column<AcceptanceCase>[] = [
    { id: 'id', label: t('Case'), width: 8, sortValue: (c) => textSortValue(c.id), render: (c) => <CellLink to={paths.training.acceptanceCase(c.id)}>{c.id}</CellLink> },
    ...(data.cases.some((c) => c.area) ? [{ id: 'area', label: t('Area'), width: 17, sortValue: (c: AcceptanceCase) => textSortValue(t(c.area)), render: (c: AcceptanceCase) => <CellStrong>{t(c.area)}</CellStrong> }] : []),
    { id: 'roles', label: t('Role used'), width: 20, sortValue: (c) => textSortValue(roleText(c)), render: (c) => <CellMuted>{roleText(c)}</CellMuted> },
    { id: 'result', label: t('Result'), width: 14, sortValue: (c) => textSortValue(t(c.result)), render: (c) => <StateBadge state={c.result} /> },
    { id: 'observed', label: t('Observed outcome'), width: 41, sortValue: (c) => textSortValue(t(c.observed)), render: (c) => <CellMuted>{t(c.observed)}</CellMuted> },
  ]
  const table = useTableState(data.cases, {
    columns,
    searchKeys: ['id', 'area', 'roles', 'observed'],
    filters: [
      { id: 'result', value: (c) => c.result },
      { id: 'role', value: (c) => c.roles.join(', '), matches: (c, wanted) => c.roles.some((r) => r === wanted) },
    ],
    sortKey: 'id',
  })
  const filters: FilterControl[] = [
    { id: 'result', label: t('Result'), allLabel: t('All results'), minWidth: 160, options: RESULTS.map((v) => ({ value: v, label: t(v) })) },
    { id: 'role', label: t('Role'), allLabel: t('All roles'), minWidth: 150, options: ROLES.map((v) => ({ value: v, label: t(v) })) },
  ]
  return (
    <>
      <Stack gap={36}>
        <PageHeader
          title={t('{0} of {1} acceptance cases passed', summary.passed, summary.total)}
          subtitle={
            data.run
              ? t('{0} failed and {1} were not executed. Run on {2} in {3}.', summary.failed, summary.notExecuted, fmt.date(data.evaluatedOn), data.run.environment)
              : t('{0} failed and {1} were not executed. Every case ran on the test copy.', summary.failed, summary.notExecuted)
          }
        />
        <DataTable
          table={table}
          columns={columns}
          filters={filters}
          minWidth={860}
          searchPlaceholder={t('Search case, area or outcome')}
          toolbarRight={
            <Button kind="out" onClick={() => setReportOpen(true)}>
              <Icon name="download" size={16} strokeWidth={1.6} />
              {t('Download test report')}
            </Button>
          }
        />
      </Stack>
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} data={data} summary={summary} />
    </>
  )
}

export default function Acceptance() {
  const { t } = useI18n()
  const acceptance = useAcceptance()
  return (
    <Page title={t('Lighthouse · Acceptance')} width="wide">
      <AsyncContent
        resource={acceptance}
        skeleton={<AcceptanceSkeleton />}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data.run === null}
        empty={<NotExecuted text={t('No acceptance run has been recorded yet.')} />}
      >
        {(data) => <AcceptanceContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
