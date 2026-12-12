import { paths } from '../../../app/paths'
import { Button } from '../../../components/Button/Button'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useReturnState } from '../../../hooks/useReturnState'
import { useI18n } from '../../../i18n/useI18n'
import { distinctValues, toOptions } from '../../../lib/options'
import { textSortValue } from '../../../lib/sort'
import type { Recommendation } from '../../../services/types/employee-learning'
import { NoteBox } from '../learning/NoteBox'
import styles from './MyTraining.module.css'

const SEARCH_KEYS = ['title', 'provider'] as const
const ACCEPTED = 'Accepted'
const NOT_ACCEPTED = 'Not accepted'

export interface RecommendedPanelProps {
  rows: readonly Recommendation[]
  accepted: readonly string[]
  manager: string
  referenceDate: string
  onAccept: (id: string) => void
}

export function RecommendedPanel({ rows, accepted, manager, referenceDate, onAccept }: RecommendedPanelProps) {
  const { t, fmt } = useI18n()
  const back = useReturnState()
  const decision = (row: Recommendation) => (accepted.includes(row.id) ? ACCEPTED : NOT_ACCEPTED)
  const columns: Column<Recommendation>[] = [
    {
      id: 'course',
      label: t('Course'),
      width: 44,
      render: (row) => (
        <>
          <CellLink to={paths.employee.course(row.courseId ?? row.id)} state={back}>{row.title}</CellLink>
          <CellSub>{t('Recommended by {0} on {1}', row.recommendedBy ?? manager, fmt.date(row.recommendedOn ?? referenceDate))}</CellSub>
        </>
      ),
      sortValue: (row) => textSortValue(row.title),
    },
    { id: 'provider', label: t('Provider'), width: 17, render: (row) => row.provider, sortValue: (row) => textSortValue(row.provider) },
    {
      id: 'duration',
      label: t('Duration'),
      width: 11,
      render: (row) => (row.durationHours === null ? <CellMuted>{t('missing')}</CellMuted> : fmt.duration(row.durationHours)),
      sortValue: (row) => row.durationHours,
    },
    {
      id: 'state',
      label: t('State'),
      width: 16,
      render: (row) => (decision(row) === ACCEPTED ? <StateBadge state="Approved" label={t(ACCEPTED)} /> : <StateBadge state="Not Started" label={t(NOT_ACCEPTED)} />),
      sortValue: (row) => decision(row),
    },
    {
      id: 'action',
      label: '',
      width: 12,
      align: 'right',
      sortable: false,
      render: (row) =>
        decision(row) === NOT_ACCEPTED && (
          <Button kind="out" size="sm" aria-label={t('Accept {0}', row.title)} onClick={() => onAccept(row.id)}>
            {t('Accept')}
          </Button>
        ),
    },
  ]
  const filters: FilterControl[] = [
    { id: 'state', label: t('State'), allLabel: t('All states'), options: toOptions([NOT_ACCEPTED, ACCEPTED], t), minWidth: 170 },
    { id: 'provider', label: t('Provider'), allLabel: t('All providers'), options: toOptions(distinctValues(rows, (row) => row.provider)), minWidth: 180 },
  ]
  const table = useTableState(rows, {
    columns,
    searchKeys: SEARCH_KEYS,
    filters: [
      { id: 'state', value: decision },
      { id: 'provider', value: (row) => row.provider },
    ],
    pageSize: Math.max(rows.length, 1),
  })
  return (
    <div className={styles.stack12}>
      <DataTable
        table={table}
        columns={columns}
        caption={t('Recommended')}
        searchPlaceholder={t('Search courses')}
        filters={filters}
        rowTarget={(row) => ({ href: paths.employee.course(row.courseId ?? row.id), state: back })}
      />
      {rows.length > 0 && accepted.length === rows.length && (
        <OkMessage>{rows.length === 2 ? t('Both recommendations accepted. They stay listed here as optional courses.') : t('All recommendations accepted. They stay listed here as optional courses.')}</OkMessage>
      )}
      <NoteBox icon="dash" tone="muted">
        {t('Recommendations are optional. Accepting one, or all, never adds a mandatory training and never changes your compliance.')}
      </NoteBox>
    </div>
  )
}
