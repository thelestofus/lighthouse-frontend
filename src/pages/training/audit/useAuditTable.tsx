import { CellMuted, CellOpen, CellStrong, CellSub, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl, TableState } from '../../../components/DataTable'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import type { AuditEntry } from '../../../services/types/training-ops'

const ROLES = ['Employee', 'Manager', 'Training', 'Finance', 'System']
const PERIODS = ['Last 7 days', '8 to 14 days ago', '15 to 30 days ago']

function moment(entry: AuditEntry): string {
  return `${entry.date.replaceAll('-', '')}${(entry.time ?? '00:00').replace(':', '')}`
}

export interface AuditTable {
  table: TableState<AuditEntry>
  columns: Column<AuditEntry>[]
  filters: FilterControl[]
}

export function useAuditTable(entries: readonly AuditEntry[], onOpen: (id: string) => void): AuditTable {
  const { t, fmt } = useI18n()
  const change = (entry: AuditEntry) => (entry.before === 'Not applicable' ? t(entry.after, ...(entry.afterValues ?? [])) : t(`${entry.before} → ${entry.after}`))
  const columns: Column<AuditEntry>[] = [
    {
      id: 'when',
      label: t('When'),
      width: 15,
      sortValue: moment,
      render: (entry) => <CellMuted>{entry.time ? `${fmt.date(entry.date)} ${entry.time}` : fmt.date(entry.date)}</CellMuted>,
    },
    {
      id: 'actor',
      label: t('Actor'),
      width: 19,
      sortValue: (entry) => textSortValue(t(entry.actor)),
      render: (entry) => (
        <>
          <CellStrong>{t(entry.actor)}</CellStrong>
          <CellSub>{t(entry.actorNote ?? entry.role)}</CellSub>
        </>
      ),
    },
    { id: 'event', label: t('Event'), width: 27, sortValue: (entry) => textSortValue(t(entry.event, ...(entry.eventValues ?? []))), render: (entry) => <CellOpen onClick={() => onOpen(entry.id)}>{t(entry.event, ...(entry.eventValues ?? []))}</CellOpen> },
    { id: 'chg', label: t('Change'), width: 24, sortValue: (entry) => textSortValue(change(entry)), render: (entry) => <CellMuted>{change(entry)}</CellMuted> },
    { id: 'src', label: t('Source'), width: 15, sortValue: (entry) => textSortValue(t(entry.sourceFile)), render: (entry) => <CellMuted>{t(entry.sourceFile)}</CellMuted> },
  ]
  const table = useTableState(entries, {
    columns,
    searchKeys: ['actor', 'event', 'sourceFile', 'sourceRow', 'before', 'after', 'eventType'],
    filters: [
      { id: 'role', value: (entry) => entry.role },
      { id: 'etype', value: (entry) => entry.eventType },
      { id: 'period', value: (entry) => entry.period },
    ],
    sortKey: 'when',
    direction: -1,
  })
  const eventTypes = [...new Set(entries.map((entry) => entry.eventType))].sort()
  const filters: FilterControl[] = [
    { id: 'role', label: t('Actor role'), allLabel: t('All actor roles'), minWidth: 170, options: ROLES.map((value) => ({ value, label: t(value) })) },
    { id: 'etype', label: t('Event type'), allLabel: t('All event types'), minWidth: 190, options: eventTypes.map((value) => ({ value, label: t(value) })) },
    { id: 'period', label: t('Date range'), allLabel: t('All dates'), minWidth: 170, options: PERIODS.map((value) => ({ value, label: t(value) })) },
  ]
  return { table, columns, filters }
}
