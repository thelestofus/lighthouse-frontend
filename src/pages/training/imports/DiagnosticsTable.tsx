import { CellMuted, CellOpen, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl, TableState } from '../../../components/DataTable'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import type { ImportDiagnostic } from '../../../services/types/training-ops'

export const DIAGNOSTIC_TYPE_FILTER = 'type'

function distinct(values: readonly string[]): string[] {
  return [...new Set(values)]
}

export interface DiagnosticsTableModel {
  table: TableState<ImportDiagnostic>
  columns: Column<ImportDiagnostic>[]
  filters: FilterControl[]
}

export function useDiagnosticsTable(diagnostics: readonly ImportDiagnostic[], onOpen: (id: string) => void): DiagnosticsTableModel {
  const { t } = useI18n()
  const raw = (item: ImportDiagnostic) => t(item.raw, ...(item.rawValues ?? []))
  const columns: Column<ImportDiagnostic>[] = [
    { id: 'type', label: t('Type'), width: 26, sortValue: (item) => textSortValue(t(item.type)), render: (item) => <CellOpen onClick={() => onOpen(item.id)}>{t(item.type)}</CellOpen> },
    { id: 'file', label: t('File'), width: 20, sortValue: (item) => textSortValue(t(item.file)), render: (item) => <CellMuted>{t(item.file)}</CellMuted> },
    { id: 'row', label: t('Row'), width: 9, sortValue: (item) => item.row, render: (item) => item.row ?? t('missing') },
    { id: 'raw', label: t('Raw value'), width: 31, sortValue: (item) => textSortValue(raw(item)), render: (item) => <CellMuted>{raw(item)}</CellMuted> },
    { id: 'outcome', label: t('Outcome'), width: 14, sortValue: (item) => textSortValue(t(item.outcome)), render: (item) => t(item.outcome) },
  ]
  const table = useTableState(diagnostics, {
    columns,
    searchKeys: ['type', 'file', 'raw', 'rawValues', 'row', 'outcome'],
    filters: [
      { id: DIAGNOSTIC_TYPE_FILTER, value: (item) => item.type },
      { id: 'file', value: (item) => item.file },
    ],
    sortKey: 'type',
    pageSize: 8,
  })
  const filters: FilterControl[] = [
    { id: DIAGNOSTIC_TYPE_FILTER, label: t('Type'), allLabel: t('All types'), minWidth: 230, options: distinct(diagnostics.map((item) => item.type)).sort().map((value) => ({ value, label: t(value) })) },
    { id: 'file', label: t('File'), allLabel: t('All files'), minWidth: 190, options: distinct(diagnostics.map((item) => item.file)).map((value) => ({ value, label: t(value) })) },
  ]
  return { table, columns, filters }
}

export function DiagnosticsTable({ model, onOpen }: { model: DiagnosticsTableModel; onOpen: (id: string) => void }) {
  const { t } = useI18n()
  return <DataTable table={model.table} columns={model.columns} filters={model.filters} minWidth={760} searchPlaceholder={t('Search type, file, row or raw value')} rowTarget={(item) => ({ onOpen: () => onOpen(item.id) })} />
}
