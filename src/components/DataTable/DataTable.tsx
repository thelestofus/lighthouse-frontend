import { useState } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { Button } from '../Button/Button'
import { VisuallyHidden } from '../Layout/Blocks'
import { alignClass } from './alignClass'
import { useRowsCrossfade } from './useRowsCrossfade'
import { TableHead } from './TableHead'
import { TablePager } from './TablePager'
import { TableRow } from './TableRow'
import type { RowTarget } from './TableRow'
import { TableToolbar } from './TableToolbar'
import type { FilterControl } from './TableToolbar'
import type { Column, TableMinWidth } from './types'
import type { TableState } from './useTableState'
import tableStyles from './Table.module.css'
import styles from './DataTable.module.css'

export interface DataTableProps<Row extends { id: string }> {
  table: TableState<Row>
  columns: readonly Column<Row>[]
  minWidth?: TableMinWidth
  caption?: string
  selectable?: boolean
  searchPlaceholder?: string
  filters?: readonly FilterControl[]
  toolbarRight?: ReactNode
  hidePager?: boolean
  fixedLayout?: boolean
  wideSuggestions?: boolean
  rowTarget?: (row: Row) => RowTarget | undefined
}

function useFreshRows(viewKey: string): boolean {
  const [seen, setSeen] = useState(viewKey)
  const [fresh, setFresh] = useState(false)
  if (seen !== viewKey) {
    setSeen(viewKey)
    setFresh(true)
  }
  return fresh
}

function RowCells<Row extends { id: string }>({ row, columns, table, selectable, target }: { row: Row; columns: readonly Column<Row>[]; table: TableState<Row>; selectable: boolean; target?: RowTarget }) {
  const { t } = useI18n()
  return (
    <TableRow target={target}>
      {selectable && (
        <td className={styles.selectCell}>
          <label className={cx(styles.checkLabel, styles.rowCheck)}>
            <input type="checkbox" checked={table.isSelected(row.id)} onChange={() => table.toggleRow(row.id)} className={styles.check} />
            <VisuallyHidden>{t('Select row')}</VisuallyHidden>
          </label>
        </td>
      )}
      {columns.map((column, index) => {
        const Cell = index === 0 ? 'th' : 'td'
        return (
          <Cell
            key={column.id}
            scope={index === 0 ? 'row' : undefined}
            className={cx(styles.cell, alignClass(column.align ?? 'left'), column.numeric && styles.numeric)}
          >
            {column.render(row)}
          </Cell>
        )
      })}
    </TableRow>
  )
}

function NoResults({ onClear }: { onClear: () => void }) {
  const { t } = useI18n()
  return (
    <div className={styles.empty}>
      <div className={styles.emptyTitle}>{t('No results')}</div>
      <div className={styles.emptyText}>{t('Try another search or clear the filters.')}</div>
      <div className={styles.emptyAction}>
        <Button kind="out" size="sm" onClick={onClear}>
          {t('Clear search and filters')}
        </Button>
      </div>
    </div>
  )
}

export function DataTable<Row extends { id: string }>({
  table,
  columns,
  minWidth = 720,
  caption,
  selectable = false,
  searchPlaceholder,
  filters,
  toolbarRight,
  hidePager = false,
  fixedLayout = false,
  wideSuggestions = false,
  rowTarget,
}: DataTableProps<Row>) {
  const fresh = useFreshRows(table.viewKey)
  const scrollRef = useRowsCrossfade(table.viewKey)
  const hasToolbar = table.searchable || (filters?.length ?? 0) > 0 || toolbarRight !== undefined
  return (
    <div className={styles.root}>
      {hasToolbar && <TableToolbar table={table} wideSuggestions={wideSuggestions} searchPlaceholder={searchPlaceholder} filters={filters} right={toolbarRight} />}
      <div ref={scrollRef} className={tableStyles.scroll}>
        <table className={cx(tableStyles.table, tableStyles[`min${minWidth}`], fixedLayout && tableStyles.fixed)}>
          {caption && <caption className={styles.hidden}>{caption}</caption>}
          <TableHead columns={columns} table={table} selectable={selectable} />
          <tbody key={table.viewKey} className={fresh ? styles.fresh : undefined}>
            {table.rows.map((row) => (
              <RowCells key={row.id} row={row} columns={columns} table={table} selectable={selectable} target={rowTarget?.(row)} />
            ))}
          </tbody>
        </table>
      </div>
      {table.total === 0 && <NoResults onClear={table.clearAll} />}
      {table.total > 0 && !hidePager && <TablePager table={table} />}
    </div>
  )
}
