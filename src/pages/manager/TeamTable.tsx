import { useMemo } from 'react'
import { paths } from '../../app/paths'
import { Button } from '../../components/Button/Button'
import { CellLink, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl, TableFilter, TableState } from '../../components/DataTable'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import type { StateKey } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { textSortValue } from '../../lib/sort'
import type { Team, TeamRow } from '../../services/types/manager'
import { timeToFinish } from './managerText'
import styles from './Team.module.css'

const STATE_RANK: Partial<Record<StateKey, number>> = { 'Non-Compliant': 1, 'At Risk': 2, Compliant: 3, Unresolved: 4 }
const MISSING = 'missing'
const OVERDUE_BUCKETS = ['0', '1', '2-5', '6+'] as const

function overdueBucket(row: TeamRow): string {
  if (row.overdueCount === 0) return '0'
  if (row.overdueCount === 1) return '1'
  return row.overdueCount <= 5 ? '2-5' : '6+'
}

function sortKeyForTime(row: TeamRow): number {
  if (row.state === 'Non-Compliant') return row.overdueHours + (row.missingDurations > 0 ? 0.001 : 0)
  return { 'At Risk': 900, Compliant: 950 }[row.state as 'At Risk' | 'Compliant'] ?? 990
}

function isoToSort(iso: string | null): number | null {
  return iso === null ? null : Number(iso.replaceAll('-', ''))
}

function businessUnits(rows: readonly TeamRow[]): string[] {
  const counts = new Map<string, number>()
  for (const row of rows) if (row.businessUnit !== null) counts.set(row.businessUnit, (counts.get(row.businessUnit) ?? 0) + 1)
  const names = [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b))
  return [...names, MISSING]
}

const FILTERS: readonly TableFilter<TeamRow>[] = [
  { id: 'st', value: (row) => row.state },
  { id: 'bu', value: (row) => row.businessUnit ?? MISSING },
  { id: 'typ', value: (row) => row.employeeType },
  { id: 'ovb', value: overdueBucket },
]

export function useTeamTable(team: Team): { table: TableState<TeamRow>; columns: Column<TeamRow>[] } {
  const { t, fmt } = useI18n()
  const columns: Column<TeamRow>[] = useMemo(
    () => [
      {
        id: 'name',
        label: t('Person'),
        width: 24,
        sortValue: (row) => textSortValue(row.name),
        render: (row) => (
          <>
            <CellLink to={paths.manager.person(row.id)}>{row.name}</CellLink>
            <CellSub>{row.jobTitle}</CellSub>
          </>
        ),
      },
      {
        id: 'bu',
        label: t('Business unit'),
        width: 12,
        numeric: true,
        sortValue: (row) => row.businessUnit?.toLowerCase() ?? '~',
        render: (row) => (
          <>
            {row.businessUnit ?? t('missing')}
            <CellSub>{t(row.employeeType)}</CellSub>
          </>
        ),
      },
      { id: 'n', label: t('Overdue'), width: 9, numeric: true, sortValue: (row) => row.overdueCount, render: (row) => row.overdueCount },
      {
        id: 'time',
        label: t('Time to finish'),
        width: 17,
        numeric: true,
        sortValue: sortKeyForTime,
        render: (row) => timeToFinish(row, t, fmt),
      },
      {
        id: 'od',
        label: t('Oldest overdue'),
        width: 17,
        numeric: true,
        sortValue: (row) => isoToSort(row.oldestOverdue),
        render: (row) => (
          <>
            {row.oldestOverdue ? fmt.date(row.oldestOverdue) : t('None')}
            {row.nextDue && <CellSub>{t('Next due {0}', fmt.date(row.nextDue))}</CellSub>}
          </>
        ),
      },
      { id: 'st', label: t('State'), width: 17, sortValue: (row) => STATE_RANK[row.state] ?? 9, render: (row) => <StateBadge state={row.state} /> },
    ],
    [t, fmt],
  )
  const table = useTableState(team.rows, { columns, searchKeys: ['name'], filters: FILTERS, sortKey: 'time' })
  return { table, columns }
}

export function teamFilters(team: Team, t: (key: string) => string): FilterControl[] {
  return [
    { id: 'st', label: t('State'), allLabel: t('All states'), options: team.stateCounts.map((item) => ({ value: item.state, label: t(item.state) })) },
    { id: 'bu', label: t('Business unit'), allLabel: t('All business units'), options: businessUnits(team.rows).map((unit) => ({ value: unit, label: t(unit) })) },
    { id: 'typ', label: t('Employee type'), allLabel: t('Internal and external'), minWidth: 190, options: ['Internal', 'External'].map((type) => ({ value: type, label: t(type) })) },
    {
      id: 'ovb',
      label: t('Overdue'),
      allLabel: t('Any overdue count'),
      minWidth: 190,
      options: OVERDUE_BUCKETS.map((bucket) => ({ value: bucket, label: t({ '0': 'None overdue', '1': '1 overdue', '2-5': '2 to 5 overdue', '6+': '6 or more overdue' }[bucket]) })),
    },
  ]
}

export function StateChips({ team, table }: { team: Team; table: TableState<TeamRow> }) {
  const { t } = useI18n()
  const current = table.filterValue('st')
  return (
    <div role="group" aria-label={t('Filter by state')} className={styles.chips}>
      {team.stateCounts.map((item) => {
        const on = current === item.state
        return (
          <button
            key={item.state}
            type="button"
            aria-pressed={on}
            className={cx(on ? undefined : 'quiet', styles.chip, on && styles.chipOn)}
            onClick={() => table.setFilter('st', on ? '' : item.state)}
          >
            <b className={styles.chipCount}>{item.count}</b>
            <StateBadge state={item.state} />
          </button>
        )
      })}
    </div>
  )
}

export function BulkBar({ table, remindUnavailable = false, onRemind, onRecommend, onAssign }: { table: TableState<TeamRow>; remindUnavailable?: boolean; onRemind: () => void; onRecommend: () => void; onAssign: () => void }) {
  const { t } = useI18n()
  const count = table.selectedCount
  return (
    <div role="region" aria-label={t('Actions for the selected people')} className={styles.bulk}>
      <b className={styles.bulkCount}>{count === 1 ? t('1 person selected') : t('{0} people selected', count)}</b>
      <Button kind="out" disabled={remindUnavailable} onClick={onRemind} aria-label={t('Remind selected people')}>{t('Remind')}</Button>
      <Button kind="out" onClick={onRecommend} aria-label={t('Recommend to selected people')}>{t('Recommend')}</Button>
      <Button kind="out" onClick={onAssign} aria-label={t('Assign mandatory to selected people')}>{t('Assign mandatory')}</Button>
      <Button kind="ghost" onClick={table.clearSelection} aria-label={t('Clear selection')}>{t('Clear')}</Button>
    </div>
  )
}

export function TeamTable({ team, table, columns }: { team: Team; table: TableState<TeamRow>; columns: readonly Column<TeamRow>[] }) {
  const { t } = useI18n()
  return (
    <DataTable
      table={table}
      columns={columns}
      rowTarget={(row) => ({ href: paths.manager.person(row.id) })}
      caption={t('Direct reports of {0}', team.manager)}
      selectable
      minWidth={780}
      searchPlaceholder={t('Search by name')}
      filters={teamFilters(team, t)}
    />
  )
}
