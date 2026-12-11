import type { ReactNode } from 'react'
import type { SortValue } from '../../lib/sort'

export type CellAlign = 'left' | 'right' | 'center'

export type TableMinWidth = 560 | 600 | 620 | 640 | 720 | 760 | 780 | 820 | 860 | 980 | 1000

interface ColumnBase<Row> {
  id: string
  label: ReactNode
  render: (row: Row) => ReactNode
  width?: number
  align?: CellAlign
  numeric?: boolean
}

export interface SortableColumn<Row> extends ColumnBase<Row> {
  sortable?: true
  sortValue: (row: Row) => SortValue
}

export interface PlainColumn<Row> extends ColumnBase<Row> {
  sortable: false
}

export type Column<Row> = SortableColumn<Row> | PlainColumn<Row>
