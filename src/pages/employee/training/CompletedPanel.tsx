import { paths } from '../../../app/paths'
import { ButtonLink } from '../../../components/Button/Button'
import { CellLink, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import type { CompletedTraining, TableSort } from '../../../services/types/employee-learning'

export interface CompletedPanelProps {
  rows: readonly CompletedTraining[]
  sort: TableSort
  pageSize: number
  openEvidence: (evidenceId: string) => void
}

export function CompletedPanel({ rows, sort, pageSize, openEvidence }: CompletedPanelProps) {
  const { t, fmt } = useI18n()
  const columns: Column<CompletedTraining>[] = [
    {
      id: 'title',
      label: t('Training'),
      width: 42,
      render: (row) => (
        <>
          <CellLink to={paths.employee.course(row.id)}>{row.title}</CellLink>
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
    {
      id: 'actions',
      label: '',
      width: 6,
      align: 'right',
      sortable: false,
      render: (row) => (
        <ButtonLink to={paths.employee.course(row.id)} kind="out" size="sm" ariaLabel={t('View {0}', row.title)}>
          {t('View')}
        </ButtonLink>
      ),
    },
  ]
  const table = useTableState(rows, { columns, sortKey: sort.column, direction: sort.direction, pageSize })
  return <DataTable table={table} columns={columns} caption={t('Completed mandatory trainings')} hidePager />
}
