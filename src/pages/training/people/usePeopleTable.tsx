import { paths } from '../../../app/paths'
import { CellLink, CellMuted, CellSub, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl, TableFilter, TableState } from '../../../components/DataTable'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import { CONFORMING, UNDETERMINED, employeeType, hasStateFilterRows, matchesStateFilter, presentStates, stateRank } from '../../../lib/unitPeople'
import type { UnitPerson } from '../../../services/types/people'

export const STATE_FILTER = 'st'

const FILTERS: readonly TableFilter<UnitPerson>[] = [
  { id: STATE_FILTER, value: (row) => row.state, matches: (row, wanted) => matchesStateFilter(row.state, wanted) },
  { id: 'typ', value: (row) => employeeType(row.category) ?? '' },
]

export interface PeopleTableOptions {
  unitIdOf: (row: UnitPerson) => string
  withUnit: boolean
}

export interface PeopleTable {
  table: TableState<UnitPerson>
  columns: Column<UnitPerson>[]
  filters: FilterControl[]
}

export function usePeopleTable(rows: readonly UnitPerson[], { unitIdOf, withUnit }: PeopleTableOptions): PeopleTable {
  const { t } = useI18n()
  const person: Column<UnitPerson> = {
    id: 'name',
    label: t('Person'),
    width: withUnit ? 26 : 34,
    sortValue: (row) => textSortValue(row.name ?? row.id),
    render: (row) => (
      <>
        <CellLink to={paths.training.businessUnitPerson(unitIdOf(row), row.id)}>{row.name ?? t('missing')}</CellLink>
        {row.jobTitle && <CellSub>{row.jobTitle}</CellSub>}
      </>
    ),
  }
  const unit: Column<UnitPerson> = { id: 'bu', label: t('Business unit'), width: 16, sortValue: (row) => textSortValue(t(row.businessUnit)), render: (row) => <CellMuted>{t(row.businessUnit)}</CellMuted> }
  const columns: Column<UnitPerson>[] = [
    person,
    ...(withUnit ? [unit] : []),
    {
      id: 'typ',
      label: t('Employee type'),
      width: withUnit ? 13 : 16,
      sortValue: (row) => employeeType(row.category) ?? '~',
      render: (row) => t(employeeType(row.category) ?? 'missing'),
    },
    { id: 'obl', label: t('Obligations'), width: withUnit ? 10 : 12, numeric: true, sortValue: (row) => row.obligations, render: (row) => row.obligations },
    { id: 'od', label: t('Overdue'), width: withUnit ? 10 : 11, numeric: true, sortValue: (row) => row.nonCompliant, render: (row) => row.nonCompliant },
    { id: 'risk', label: t('At Risk'), width: withUnit ? 10 : 11, numeric: true, sortValue: (row) => row.atRisk, render: (row) => row.atRisk },
    { id: STATE_FILTER, label: t('State'), width: withUnit ? 15 : 16, sortValue: (row) => stateRank(row.state) * 1000 - row.nonCompliant, render: (row) => <StateBadge state={row.state} /> },
  ]
  const table = useTableState(rows, { columns, searchKeys: ['name', 'jobTitle'], filters: FILTERS, sortKey: STATE_FILTER, foldSearch: true })
  const types = [...new Set(rows.map((row) => employeeType(row.category)).filter((type): type is string => type !== null))].sort()
  const groups = [
    { value: CONFORMING, label: t('Employees compliant') },
    ...presentStates(rows).map((state) => ({ value: state, label: t(state) })),
    { value: UNDETERMINED, label: t('Not determinable') },
  ].filter((option) => hasStateFilterRows(rows, option.value))
  const filters: FilterControl[] = [
    { id: STATE_FILTER, label: t('State'), allLabel: t('All states'), minWidth: 210, options: groups },
    { id: 'typ', label: t('Employee type'), allLabel: t('Internal and external'), minWidth: 190, options: types.map((type) => ({ value: type, label: t(type) })) },
  ]
  return { table, columns, filters }
}
