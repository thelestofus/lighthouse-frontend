import { useMemo } from 'react'
import { paths } from '../../../app/paths'
import { AsyncContent } from '../../../components/Async/AsyncContent'
import { ErrorState } from '../../../components/Async/ErrorState'
import { CellLink, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, TableFilter } from '../../../components/DataTable'
import { EmptyState } from '../../../components/EmptyState/EmptyState'
import { Section } from '../../../components/Layout/Section'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useUnitPeople } from '../../../hooks/useUnitPeople'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import { employeeType, presentStates, stateRank } from '../../../lib/unitPeople'
import type { BusinessUnitRow } from '../../../services/types/training-ops'
import type { UnitPerson } from '../../../services/types/people'

const FILTERS: readonly TableFilter<UnitPerson>[] = [
  { id: 'st', value: (row) => row.state },
  { id: 'typ', value: (row) => employeeType(row.category) ?? '' },
]

function PeopleTable({ unit, rows }: { unit: BusinessUnitRow; rows: UnitPerson[] }) {
  const { t } = useI18n()
  const columns: Column<UnitPerson>[] = useMemo(
    () => [
      {
        id: 'name',
        label: t('Person'),
        width: 34,
        sortValue: (row) => textSortValue(row.name ?? row.id),
        render: (row) => (
          <>
            <CellLink to={paths.training.businessUnitPerson(unit.id, row.id)}>{row.name ?? t('missing')}</CellLink>
            {row.jobTitle && <CellSub>{row.jobTitle}</CellSub>}
          </>
        ),
      },
      {
        id: 'typ',
        label: t('Employee type'),
        width: 16,
        sortValue: (row) => employeeType(row.category) ?? '~',
        render: (row) => t(employeeType(row.category) ?? 'missing'),
      },
      { id: 'obl', label: t('Obligations'), width: 12, numeric: true, sortValue: (row) => row.obligations, render: (row) => row.obligations },
      { id: 'od', label: t('Overdue'), width: 11, numeric: true, sortValue: (row) => row.nonCompliant, render: (row) => row.nonCompliant },
      { id: 'risk', label: t('At Risk'), width: 11, numeric: true, sortValue: (row) => row.atRisk, render: (row) => row.atRisk },
      { id: 'st', label: t('State'), width: 16, sortValue: (row) => stateRank(row.state) * 1000 - row.nonCompliant, render: (row) => <StateBadge state={row.state} /> },
    ],
    [t, unit.id],
  )
  const table = useTableState(rows, { columns, searchKeys: ['name', 'jobTitle'], filters: FILTERS, sortKey: 'st', foldSearch: true })
  const types = [...new Set(rows.map((row) => employeeType(row.category)).filter((type): type is string => type !== null))].sort()
  return (
    <DataTable
      table={table}
      columns={columns}
      minWidth={720}
      caption={t('People of {0}', t(unit.name))}
      searchPlaceholder={t('Search people')}
      filters={[
        { id: 'st', label: t('State'), allLabel: t('All states'), options: presentStates(rows).map((state) => ({ value: state, label: t(state) })) },
        { id: 'typ', label: t('Employee type'), allLabel: t('Internal and external'), minWidth: 190, options: types.map((type) => ({ value: type, label: t(type) })) },
      ]}
    />
  )
}

export function UnitPeopleSection({ unit }: { unit: BusinessUnitRow }) {
  const { t } = useI18n()
  const people = useUnitPeople(unit.name)
  return (
    <Section title={t('People')} note={t('Active people of the business unit. Select a person for their mandatory trainings and where each deadline comes from.')}>
      <AsyncContent
        resource={people}
        skeleton={
          <Skeleton>
            <TableSkeleton />
          </Skeleton>
        }
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(rows) => rows.length === 0}
        empty={<EmptyState title={t('People')} text={t('No active people in this business unit.')} />}
      >
        {(rows) => <PeopleTable unit={unit} rows={rows} />}
      </AsyncContent>
    </Section>
  )
}
