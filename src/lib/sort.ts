export type SortValue = number | string | null

export function compareSortValues(a: SortValue, b: SortValue): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  if (a > b) return 1
  if (a < b) return -1
  return 0
}

export function textSortValue(value: string | null | undefined): SortValue {
  if (value === null || value === undefined || value === '') return null
  return value.toLowerCase()
}
