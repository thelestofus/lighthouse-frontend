import type { SelectOption } from '../components/Form/Select'

export function distinctValues<T>(rows: readonly T[], value: (row: T) => string): string[] {
  return [...new Set(rows.map(value))].sort((a, b) => a.localeCompare(b))
}

export function toOptions(values: readonly string[], label: (value: string) => string = (value) => value): SelectOption[] {
  return values.map((value) => ({ value, label: label(value) }))
}
