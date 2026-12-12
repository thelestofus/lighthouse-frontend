import { paths } from '../../../app/paths'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useReturnState } from '../../../hooks/useReturnState'
import { useI18n } from '../../../i18n/useI18n'
import { distinctValues, toOptions } from '../../../lib/options'
import { textSortValue } from '../../../lib/sort'
import type { TableSort, TodoTraining } from '../../../services/types/employee-learning'

const SEVERITY: Record<string, number> = { 'Non-Compliant': 1, 'At Risk': 2, Compliant: 3 }
const SEARCH_KEYS = ['title', 'provider'] as const

export interface TodoPanelProps {
  rows: readonly TodoTraining[]
  sort: TableSort
  pageSize: number
  openEvidence: (evidenceId: string) => void
}

export function TodoPanel({ rows, sort, pageSize, openEvidence }: TodoPanelProps) {
  const { t, fmt } = useI18n()
  const back = useReturnState()
  const columns: Column<TodoTraining>[] = [
    {
      id: 'title',
      label: t('Training'),
      width: 44,
      render: (row) => (
        <>
          <CellLink to={paths.employee.course(row.id)} state={back}>{row.title}</CellLink>
          <CellSub>{t('{0} · {1} complete', row.provider, fmt.percent(row.percentComplete, 0))}</CellSub>
        </>
      ),
      sortValue: (row) => textSortValue(row.title),
    },
    {
      id: 'due',
      label: t('Due'),
      width: 11,
      render: (row) => <NumButton onClick={() => openEvidence(row.evidenceId)}>{fmt.date(row.due)}</NumButton>,
      sortValue: (row) => row.due,
    },
    { id: 'origin', label: t('Deadline from'), width: 20, numeric: true, render: (row) => t(row.origin), sortValue: (row) => textSortValue(row.origin) },
    {
      id: 'duration',
      label: t('Duration'),
      width: 10,
      render: (row) => (row.durationHours === null ? <CellMuted>{t('missing')}</CellMuted> : fmt.duration(row.durationHours)),
      sortValue: (row) => row.durationHours,
    },
    { id: 'state', label: t('State'), width: 15, render: (row) => <StateBadge state={row.state} />, sortValue: (row) => SEVERITY[row.state] ?? null },
  ]
  const filters: FilterControl[] = [
    { id: 'state', label: t('State'), allLabel: t('All states'), options: toOptions(distinctValues(rows, (row) => row.state).sort((a, b) => (SEVERITY[a] ?? 9) - (SEVERITY[b] ?? 9)), t), minWidth: 170 },
    { id: 'provider', label: t('Provider'), allLabel: t('All providers'), options: toOptions(distinctValues(rows, (row) => row.provider)), minWidth: 180 },
    { id: 'origin', label: t('Deadline from'), allLabel: t('All deadline sources'), options: toOptions(distinctValues(rows, (row) => row.origin), t), minWidth: 210 },
  ]
  const table = useTableState(rows, {
    columns,
    searchKeys: SEARCH_KEYS,
    filters: [
      { id: 'state', value: (row) => row.state },
      { id: 'provider', value: (row) => row.provider },
      { id: 'origin', value: (row) => row.origin },
    ],
    sortKey: sort.column,
    direction: sort.direction,
    pageSize,
  })
  return (
    <DataTable
      table={table}
      columns={columns}
      caption={t('Mandatory trainings to do')}
      searchPlaceholder={t('Search trainings')}
      filters={filters}
      rowTarget={(row) => ({ href: paths.employee.course(row.id), state: back })}
    />
  )
}
