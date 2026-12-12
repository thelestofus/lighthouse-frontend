import { CellMuted, CellOpen, CellStrong, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { Section } from '../../../components/Layout/Section'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import { SyncCauses } from './SyncCauses'
import type { FieldChange, SyncCause, SyncException } from '../../../services/types/training-ops'

interface ChangesSectionsProps {
  changes: readonly FieldChange[]
  causes: readonly SyncCause[]
  fieldChangeTotal: number
  onOpen: (id: string) => void
}

export function ChangesSections({ changes, causes, fieldChangeTotal, onOpen }: ChangesSectionsProps) {
  const { t, fmt } = useI18n()
  const columns: Column<FieldChange>[] = [
    { id: 'externalId', label: t('ExternalId'), width: 13, sortValue: (r) => textSortValue(r.externalId), render: (r) => <CellStrong>{r.externalId}</CellStrong> },
    { id: 'field', label: t('Field'), width: 24, sortValue: (r) => textSortValue(r.field), render: (r) => <CellOpen onClick={() => onOpen(r.id)}>{t(r.field)}</CellOpen> },
    { id: 'type', label: t('Change'), width: 12, sortValue: (r) => textSortValue(r.type), render: (r) => <StateBadge state={r.type} /> },
    { id: 'before', label: t('Before'), width: 16, sortValue: (r) => textSortValue(r.before), render: (r) => <CellMuted>{t(r.before)}</CellMuted> },
    { id: 'after', label: t('After'), width: 17, sortValue: (r) => textSortValue(r.after), render: (r) => t(r.after) },
    { id: 'cause', label: t('Cause'), width: 20, sortValue: (r) => textSortValue(r.cause), render: (r) => <CellMuted>{t(r.cause)}</CellMuted> },
  ]
  const table = useTableState(changes, {
    columns,
    searchKeys: ['externalId', 'field', 'before', 'after'],
    filters: [
      { id: 'cause', value: (r) => r.cause },
      { id: 'field', value: (r) => r.field },
      { id: 'type', value: (r) => r.type },
    ],
    sortKey: 'externalId',
    pageSize: 8,
  })
  const fields = [...new Set(changes.map((c) => c.field))].sort()
  const filters: FilterControl[] = [
    { id: 'cause', label: t('Cause'), allLabel: t('All causes'), minWidth: 210, options: causes.map((c) => ({ value: c.title, label: t(c.title) })) },
    { id: 'field', label: t('Field'), allLabel: t('All fields'), minWidth: 200, options: fields.map((f) => ({ value: f, label: t(f) })) },
    { id: 'type', label: t('Change type'), allLabel: t('All change types'), minWidth: 170, options: ['Added', 'Removed', 'Modified'].map((v) => ({ value: v, label: t(v) })) },
  ]
  const selected = table.filterValue('cause')
  return (
    <>
      <Section title={t('Changes by cause')} note={t('Select a cause to filter the field changes below')}>
        <SyncCauses causes={causes} selected={selected} onPick={(title) => table.setFilter('cause', selected === title ? '' : title)} />
      </Section>
      <Section title={t('Field changes')} note={t('{0} field changes in total. The table lists sample rows. Select a field to see where the value came from.', fmt.integer(fieldChangeTotal))}>
        <DataTable table={table} columns={columns} filters={filters} minWidth={720} searchPlaceholder={t('Search ExternalId, field or value')} rowTarget={(r) => ({ onOpen: () => onOpen(r.id) })} />
      </Section>
    </>
  )
}

export function ExceptionsTable({ exceptions, onOpen }: { exceptions: readonly SyncException[]; onOpen: (id: string) => void }) {
  const { t, fmt } = useI18n()
  const columns: Column<SyncException>[] = [
    { id: 'kind', label: t('Exception'), width: 34, sortValue: (r) => textSortValue(t(r.kind)), render: (r) => <CellOpen onClick={() => onOpen(r.id)}>{t(r.kind)}</CellOpen> },
    { id: 'people', label: t('People'), width: 10, align: 'right', sortValue: (r) => r.people, render: (r) => fmt.integer(r.people) },
    { id: 'status', label: t('Status'), width: 16, sortValue: (r) => textSortValue(t(r.status ?? 'N/A')), render: (r) => <CellMuted>{t(r.status ?? 'N/A')}</CellMuted> },
    { id: 'outcome', label: t('What happens in the export'), width: 40, sortValue: (r) => textSortValue(t(r.outcome)), render: (r) => <CellMuted>{t(r.outcome)}</CellMuted> },
  ]
  const table = useTableState(exceptions, {
    columns,
    searchKeys: ['kind', 'outcome', 'status'],
    filters: [{ id: 'status', value: (r) => r.status ?? '' }],
    sortKey: 'people',
    direction: -1,
  })
  const statuses = ['Needs a decision', 'Open question', 'Held back', 'Reported']
  const filters: FilterControl[] = [{ id: 'status', label: t('Status'), allLabel: t('All statuses'), minWidth: 180, options: statuses.map((v) => ({ value: v, label: t(v) })) }]
  return <DataTable table={table} columns={columns} filters={filters} minWidth={760} searchPlaceholder={t('Search exceptions')} rowTarget={(r) => ({ onOpen: () => onOpen(r.id) })} />
}
