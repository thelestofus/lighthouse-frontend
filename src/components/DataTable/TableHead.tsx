import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import { Icon } from '../Icon/Icon'
import { VisuallyHidden } from '../Layout/Blocks'
import { alignClass } from './alignClass'
import type { Column } from './types'
import type { AriaSort, TableState } from './useTableState'
import styles from './DataTable.module.css'

function SortIcon({ sort }: { sort: AriaSort }) {
  if (sort === 'ascending') return <Icon name="sortAsc" size={14} strokeWidth={1.7} />
  if (sort === 'descending') return <Icon name="sortDesc" size={14} strokeWidth={1.7} />
  return <Icon name="sortNone" size={14} strokeWidth={1.4} tone="disabled" />
}

interface HeadProps<Row extends { id: string }> {
  column: Column<Row>
  table: TableState<Row>
}

function HeadCell<Row extends { id: string }>({ column, table }: HeadProps<Row>) {
  const { t } = useI18n()
  const width = column.width === undefined ? undefined : widths[`w${column.width}`]
  const align = alignClass(column.align ?? 'left')
  if (column.sortable === false) {
    return (
      <th scope="col" className={cx(width, styles.plainHead, align)}>
        {column.label || <VisuallyHidden>{t('Actions')}</VisuallyHidden>}
      </th>
    )
  }
  const sort = table.ariaSort(column.id)
  return (
    <th scope="col" aria-sort={sort} className={cx(width, styles.sortableHead, align)}>
      <button type="button" className={styles.sortButton} onClick={() => table.toggleSort(column.id)}>
        {column.label}
        <SortIcon sort={sort} />
      </button>
    </th>
  )
}

interface TableHeadProps<Row extends { id: string }> {
  columns: readonly Column<Row>[]
  table: TableState<Row>
  selectable: boolean
}

export function TableHead<Row extends { id: string }>({ columns, table, selectable }: TableHeadProps<Row>) {
  const { t } = useI18n()
  return (
    <thead>
      <tr>
        {selectable && (
          <th scope="col" className={styles.selectHead}>
            <label className={cx(styles.checkLabel, styles.headCheck)}>
              <input type="checkbox" checked={table.allOnPageSelected} onChange={table.toggleAllOnPage} className={styles.check} />
              <VisuallyHidden>{t('Select all on this page')}</VisuallyHidden>
            </label>
          </th>
        )}
        {columns.map((column) => (
          <HeadCell key={column.id} column={column} table={table} />
        ))}
      </tr>
    </thead>
  )
}

