import { paths } from '../../../app/paths'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useReturnState } from '../../../hooks/useReturnState'
import { useI18n } from '../../../i18n/useI18n'
import { distinctValues, toOptions } from '../../../lib/options'
import { textSortValue } from '../../../lib/sort'
import type { VoluntaryEnrolment } from '../../../services/types/employee-learning'

const SEARCH_KEYS = ['title', 'provider'] as const

export function VoluntaryPanel({ rows, pageSize }: { rows: readonly VoluntaryEnrolment[]; pageSize: number }) {
  const { t, fmt } = useI18n()
  const back = useReturnState()
  const columns: Column<VoluntaryEnrolment>[] = [
    {
      id: 'title',
      label: t('Training'),
      width: 50,
      render: (row) => (
        <>
          <CellLink to={paths.employee.course(row.courseId)} state={back}>
            {row.title}
          </CellLink>
          <CellSub>{row.provider}</CellSub>
        </>
      ),
      sortValue: (row) => textSortValue(row.title),
    },
    { id: 'enrolledOn', label: t('Enrolled on'), width: 16, render: (row) => fmt.date(row.enrolledOn), sortValue: (row) => row.enrolledOn },
    {
      id: 'duration',
      label: t('Duration'),
      width: 14,
      render: (row) => (row.durationHours === null ? <CellMuted>{t('missing')}</CellMuted> : fmt.duration(row.durationHours)),
      sortValue: (row) => row.durationHours,
    },
    { id: 'state', label: t('State'), width: 20, render: () => <StateBadge state="Approved" label={t('Enrolled')} />, sortable: false },
  ]
  const filters: FilterControl[] = [{ id: 'provider', label: t('Provider'), allLabel: t('All providers'), options: toOptions(distinctValues(rows, (row) => row.provider)), minWidth: 180 }]
  const table = useTableState(rows, {
    columns,
    searchKeys: SEARCH_KEYS,
    filters: [{ id: 'provider', value: (row) => row.provider }],
    sortKey: 'enrolledOn',
    direction: -1,
    pageSize,
  })
  return (
    <DataTable
      table={table}
      columns={columns}
      caption={t('Voluntary enrolments')}
      searchPlaceholder={t('Search trainings')}
      filters={filters}
      rowTarget={(row) => ({ href: paths.employee.course(row.courseId), state: back })}
    />
  )
}
