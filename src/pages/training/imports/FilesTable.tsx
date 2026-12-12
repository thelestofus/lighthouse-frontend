import { CellMuted, CellOpen, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { useI18n } from '../../../i18n/useI18n'
import { createFormatter } from '../../../lib/format'
import { textSortValue } from '../../../lib/sort'
import { importFileSortTitle, importFileStatus } from '../../../services/imports'
import type { ImportFile } from '../../../services/types/training-ops'

const ENGLISH = createFormatter('en')
const DATASETS = ['Reference', 'Complementary']
const STATUSES = ['All rows accepted', 'Has unmatched rows']

export function FilesTable({ files, onOpen }: { files: readonly ImportFile[]; onOpen: (id: string) => void }) {
  const { t, fmt, lang } = useI18n()
  const titleSortValue = (file: ImportFile) => textSortValue(importFileSortTitle(file, lang, t))
  const columns: Column<ImportFile>[] = [
    {
      id: 'file',
      label: t('File'),
      width: 28,
      sortValue: titleSortValue,
      render: (file) => (
        <>
          <CellOpen onClick={() => onOpen(file.id)}>{t(file.title)}</CellOpen>
          <CellSub>{file.fileName}</CellSub>
        </>
      ),
    },
    { id: 'set', label: t('Dataset'), width: 14, sortValue: (file) => textSortValue(t(file.dataset)), render: (file) => <CellMuted>{t(file.dataset)}</CellMuted> },
    { id: 'read', label: t('Rows read'), width: 12, align: 'right', sortValue: (file) => file.rowsRead, render: (file) => ENGLISH.integer(file.rowsRead) },
    { id: 'acc', label: t('Accepted'), width: 12, align: 'right', sortValue: (file) => file.accepted, render: (file) => ENGLISH.integer(file.accepted) },
    { id: 'un', label: t('Unmatched'), width: 12, align: 'right', sortValue: (file) => file.unmatched, render: (file) => file.unmatched },
    {
      id: 'second',
      label: t('Second import'),
      width: 22,
      align: 'right',
      sortValue: (file) => file.secondImport.skipped,
      render: (file) => <CellMuted>{t('{0} new, {1} skipped', file.secondImport.added, fmt.integer(file.secondImport.skipped))}</CellMuted>,
    },
  ]
  const table = useTableState(files, {
    columns,
    searchKeys: ['title', 'fileName'],
    filters: [
      { id: 'set', value: (file) => file.dataset },
      { id: 'status', value: importFileStatus },
    ],
    sortKey: 'file',
    pageSize: 8,
  })
  const filters: FilterControl[] = [
    { id: 'set', label: t('Dataset'), allLabel: t('All datasets'), options: DATASETS.map((value) => ({ value, label: t(value) })) },
    { id: 'status', label: t('Status'), allLabel: t('All statuses'), minWidth: 190, options: STATUSES.map((value) => ({ value, label: t(value) })) },
  ]
  return <DataTable table={table} columns={columns} filters={filters} minWidth={760} searchPlaceholder={t('Search files')} rowTarget={(file) => ({ onOpen: () => onOpen(file.id) })} />
}
