import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import widths from '../../styles/widths.module.css'
import { VisuallyHidden } from '../Layout/Blocks'
import { alignClass } from './alignClass'
import { TableRow } from './TableRow'
import type { RowTarget } from './TableRow'
import type { CellAlign, TableMinWidth } from './types'
import tableStyles from './Table.module.css'
import styles from './StaticTable.module.css'

export type StaticTableVariant = 'list' | 'plain'

export interface StaticTableColumn {
  label: ReactNode
  width?: number
  align?: CellAlign
}

export interface StaticTableProps {
  columns: readonly StaticTableColumn[]
  rows: readonly (readonly ReactNode[])[]
  minWidth?: TableMinWidth
  variant?: StaticTableVariant
  rowTargets?: readonly (RowTarget | undefined)[]
}

function EmptyLabel({ variant }: { variant: StaticTableVariant }) {
  const { t } = useI18n()
  return variant === 'list' ? <br /> : <VisuallyHidden>{t('Actions')}</VisuallyHidden>
}

export function StaticTable({ columns, rows, minWidth, variant = 'list', rowTargets }: StaticTableProps) {
  const list = variant === 'list'
  const headClass = list ? styles.listHead : styles.plainHead
  const cellClass = list ? styles.listCell : styles.plainCell
  const firstClass = list ? styles.listFirst : styles.plainFirst
  return (
    <div className={tableStyles.scroll}>
      <table className={cx(tableStyles.table, tableStyles[`min${minWidth ?? (list ? 640 : 720)}`], list && styles.numbers)}>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className={cx(column.width !== undefined && widths[`w${column.width}`], headClass, alignClass(column.align ?? 'left'))}
              >
                {column.label || <EmptyLabel variant={variant} />}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <TableRow key={rowIndex} target={rowTargets?.[rowIndex]}>
              {row.map((content, index) => {
                const align = alignClass(columns[index]?.align ?? 'left')
                if (index === 0) {
                  return (
                    <th key={index} scope="row" className={cx(cellClass, firstClass, align)}>
                      {content}
                    </th>
                  )
                }
                return (
                  <td key={index} className={cx(cellClass, !list && styles.numbers, align)}>
                    {content}
                  </td>
                )
              })}
            </TableRow>
          ))}
        </tbody>
      </table>
    </div>
  )
}
