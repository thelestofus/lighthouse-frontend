import { paths } from '../../../app/paths'
import { CellLink, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useReturnState } from '../../../hooks/useReturnState'
import { useI18n } from '../../../i18n/useI18n'
import { distinctValues, toOptions } from '../../../lib/options'
import { textSortValue } from '../../../lib/sort'
import type { CompletedTraining, TableSort } from '../../../services/types/employee-learning'

const SEARCH_KEYS = ['title', 'provider'] as const

export interface CompletedPanelProps {
  rows: readonly CompletedTraining[]
  sort: TableSort
  pageSize: number
  openEvidence: (evidenceId: string) => void
}

export function CompletedPanel({ rows, sort, pageSize, openEvidence }: CompletedPanelProps) {
  const { t, fmt } = useI18n()
  const back = useReturnState()
  const columns: Column<CompletedTraining>[] = [
    {
      id: 'title',
      label: t('Training'),
      width: 48,
      render: (row) => (
        <>
          <CellLink to={paths.employee.course(row.id)} state={back}>{row.title}</CellLink>
          <CellSub>{row.provider}</CellSub>
        </>
      ),
      sortValue: (row) => textSortValue(row.title),
    },
    {
      id: 'completedOn',
      label: t('Completed on'),
      width: 15,
      render: (row) => <NumButton onClick={() => openEvidence(row.evidenceId)}>{fmt.date(row.completedOn)}</NumButton>,
      sortValue: (row) => row.completedOn,
    },
    { id: 'due', label: t('Was due'), width: 13, render: (row) => fmt.date(row.due), sortValue: (row) => row.due },
    {
      id: 'duration',
      label: t('Duration'),
      width: 12,
      render: (row) => (row.durationHours === null ? '' : fmt.duration(row.durationHours)),
      sortValue: (row) => row.durationHours,
    },
    { id: 'state', label: t('State'), width: 12, render: (row) => <StateBadge state={row.state} />, sortValue: (row) => textSortValue(row.state) },
  ]
  const filters: FilterControl[] = [
    { id: 'provider', label: t('Provider'), allLabel: t('All providers'), options: toOptions(distinctValues(rows, (row) => row.provider)), minWidth: 180 },
    { id: 'year', label: t('Completed on'), allLabel: t('All years'), options: toOptions(distinctValues(rows, (row) => row.completedOn.slice(0, 4)).reverse()), minWidth: 150 },
  ]
  const table = useTableState(rows, {
    columns,
    searchKeys: SEARCH_KEYS,
    filters: [
      { id: 'provider', value: (row) => row.provider },
      { id: 'year', value: (row) => row.completedOn.slice(0, 4) },
    ],
    sortKey: sort.column,
    direction: sort.direction,
    pageSize,
  })
  return (
    <DataTable
      table={table}
      columns={columns}
      caption={t('Completed mandatory trainings')}
      searchPlaceholder={t('Search trainings')}
      filters={filters}
      rowTarget={(row) => ({ href: paths.employee.course(row.id), state: back })}
    />
  )
}
