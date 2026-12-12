import { useState } from 'react'
import type { SortValue } from '../../lib/sort'
import { foldedLowerCase, lowerCase } from '../../lib/text'
import type { Column } from './types'
import { filterRows, searchRows, sortRows, suggestionsFor } from './tableRows'
import type { SortDirection, TableFilter } from './tableRows'

export type AriaSort = 'ascending' | 'descending' | 'none'

export interface TableStateOptions<Row> {
  columns: readonly Column<Row>[]
  searchKeys?: readonly (keyof Row)[]
  filters?: readonly TableFilter<Row>[]
  sortKey?: string
  direction?: SortDirection
  pageSize?: number
  pageSizes?: readonly number[]
  foldSearch?: boolean
}

export interface TableState<Row extends { id: string }> {
  searchable: boolean
  query: string
  hasQuery: boolean
  setQuery: (query: string) => void
  clearQuery: () => void
  suggestions: string[]
  pickSuggestion: (value: string) => void
  filterValue: (id: string) => string
  setFilter: (id: string, value: string) => void
  anyActive: boolean
  clearAll: () => void
  toggleSort: (columnId: string) => void
  ariaSort: (columnId: string) => AriaSort
  rows: Row[]
  matching: Row[]
  total: number
  from: number
  to: number
  page: number
  pages: number
  pageSize: number
  pageSizes: readonly number[]
  setPageSize: (size: number) => void
  canPrevious: boolean
  canNext: boolean
  previous: () => void
  next: () => void
  viewKey: string
  isSelected: (id: string) => boolean
  toggleRow: (id: string) => void
  allOnPageSelected: boolean
  toggleAllOnPage: () => void
  selectedIds: string[]
  selectedCount: number
  clearSelection: () => void
}

interface State {
  query: string
  filters: Readonly<Record<string, string>>
  sortKey: string
  direction: SortDirection
  page: number
  pageSize: number
  suggesting: boolean
  selected: ReadonlySet<string>
}

const NO_KEYS: readonly never[] = []
const NO_SIZES: readonly number[] = []

function sortValueOf<Row>(columns: readonly Column<Row>[], id: string): ((row: Row) => SortValue) | undefined {
  const column = columns.find((candidate) => candidate.id === id)
  return column && column.sortable !== false ? column.sortValue : undefined
}

export function useTableState<Row extends { id: string }>(allRows: readonly Row[], options: TableStateOptions<Row>): TableState<Row> {
  const { columns, searchKeys = NO_KEYS, filters = [], pageSizes = NO_SIZES, foldSearch = false } = options
  const normalize = foldSearch ? foldedLowerCase : lowerCase
  const [state, setState] = useState<State>({
    query: '',
    filters: {},
    sortKey: options.sortKey ?? '',
    direction: options.direction ?? 1,
    page: 0,
    pageSize: options.pageSize ?? 10,
    suggesting: false,
    selected: new Set(),
  })
  const patch = (changes: Partial<State>) => setState((previous) => ({ ...previous, ...changes }))

  const { pageSize } = state
  const query = normalize(state.query.trim())
  const matching = searchRows(filterRows(allRows, filters, state.filters), searchKeys, query, normalize)
  const sorted = sortRows(matching, sortValueOf(columns, state.sortKey), state.direction)
  const total = sorted.length
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(state.page, pages - 1)
  const rows = sorted.slice(page * pageSize, page * pageSize + pageSize)
  const allOnPageSelected = rows.length > 0 && rows.every((row) => state.selected.has(row.id))
  const anyFilter = filters.some((filter) => state.filters[filter.id])

  const toggleRow = (id: string) => {
    const selected = new Set(state.selected)
    if (!selected.delete(id)) selected.add(id)
    patch({ selected })
  }

  const toggleAllOnPage = () => {
    const selected = new Set(state.selected)
    for (const row of rows) {
      if (allOnPageSelected) selected.delete(row.id)
      else selected.add(row.id)
    }
    patch({ selected })
  }

  const toggleSort = (columnId: string) => {
    if (state.sortKey === columnId) patch({ direction: state.direction === 1 ? -1 : 1, page: 0 })
    else patch({ sortKey: columnId, direction: 1, page: 0 })
  }

  const ariaSort = (columnId: string): AriaSort => {
    if (state.sortKey !== columnId) return 'none'
    return state.direction === 1 ? 'ascending' : 'descending'
  }

  return {
    searchable: searchKeys.length > 0,
    query: state.query,
    hasQuery: query !== '',
    setQuery: (value) => patch({ query: value, page: 0, suggesting: true }),
    clearQuery: () => patch({ query: '', page: 0 }),
    suggestions: state.suggesting ? suggestionsFor(allRows, searchKeys, query, normalize) : [],
    pickSuggestion: (value) => patch({ query: value, suggesting: false, page: 0 }),
    filterValue: (id) => state.filters[id] ?? '',
    setFilter: (id, value) => patch({ filters: { ...state.filters, [id]: value }, page: 0 }),
    anyActive: query !== '' || anyFilter,
    clearAll: () => patch({ query: '', filters: {}, page: 0 }),
    toggleSort,
    ariaSort,
    rows,
    matching: sorted,
    total,
    from: total ? page * pageSize + 1 : 0,
    to: Math.min(total, page * pageSize + pageSize),
    page: page + 1,
    pages,
    pageSize,
    pageSizes,
    setPageSize: (size) => patch({ pageSize: size, page: 0 }),
    canPrevious: page > 0,
    canNext: page < pages - 1,
    previous: () => patch({ page: page - 1 }),
    next: () => patch({ page: page + 1 }),
    viewKey: JSON.stringify([state.query, state.filters, state.sortKey, state.direction, page, pageSize]),
    isSelected: (id) => state.selected.has(id),
    toggleRow,
    allOnPageSelected,
    toggleAllOnPage,
    selectedIds: [...state.selected],
    selectedCount: state.selected.size,
    clearSelection: () => patch({ selected: new Set() }),
  }
}
