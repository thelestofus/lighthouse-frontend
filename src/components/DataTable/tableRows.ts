import { compareSortValues } from '../../lib/sort'
import type { SortValue } from '../../lib/sort'
import { lowerCase } from '../../lib/text'
import type { TextNormalizer } from '../../lib/text'

export type SortDirection = 1 | -1

export interface TableFilter<Row> {
  id: string
  value: (row: Row) => string
  matches?: (row: Row, wanted: string) => boolean
}

export const MAX_SUGGESTIONS = 6

function searchText<Row>(row: Row, key: keyof Row): string {
  return String(row[key] || '')
}

export function filterRows<Row>(rows: readonly Row[], filters: readonly TableFilter<Row>[], selected: Readonly<Record<string, string>>): Row[] {
  return filters.reduce((current, filter) => {
    const wanted = selected[filter.id]
    return wanted ? current.filter((row) => (filter.matches ? filter.matches(row, wanted) : filter.value(row) === wanted)) : current
  }, [...rows])
}

export function searchRows<Row>(rows: readonly Row[], keys: readonly (keyof Row)[], query: string, normalize: TextNormalizer = lowerCase): Row[] {
  if (!query) return [...rows]
  return rows.filter((row) => keys.some((key) => normalize(searchText(row, key)).includes(query)))
}

export function sortRows<Row>(rows: readonly Row[], sortValue: ((row: Row) => SortValue) | undefined, direction: SortDirection): Row[] {
  if (!sortValue) return [...rows]
  return [...rows].sort((a, b) => {
    const x = sortValue(a)
    const y = sortValue(b)
    if (x === null || y === null) return compareSortValues(x, y)
    return compareSortValues(x, y) * direction
  })
}

export function suggestionsFor<Row>(rows: readonly Row[], keys: readonly (keyof Row)[], query: string, normalize: TextNormalizer = lowerCase): string[] {
  if (!query) return []
  const pool = new Set(rows.flatMap((row) => keys.map((key) => searchText(row, key))))
  return [...pool]
    .filter((value) => value !== '' && normalize(value).includes(query) && normalize(value) !== query)
    .slice(0, MAX_SUGGESTIONS)
}
