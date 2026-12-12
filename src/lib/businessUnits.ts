import type { BusinessUnitRow } from '../services/types/training-ops'

export interface UnitTotals {
  units: number
  people: number
  compliant: number
  determinable: number
  rate: number | null
  hours: number
}

export function unitTotals(rows: readonly BusinessUnitRow[]): UnitTotals {
  const people = rows.reduce((sum, row) => sum + row.activePeople, 0)
  const compliant = rows.reduce((sum, row) => sum + row.compliant, 0)
  const determinable = rows.reduce((sum, row) => sum + row.determinable, 0)
  const hours = rows.reduce((sum, row) => sum + (row.hoursToClear ?? 0), 0)
  return { units: rows.length, people, compliant, determinable, rate: determinable > 0 ? (compliant / determinable) * 100 : null, hours }
}

export function byRate(rows: readonly BusinessUnitRow[]): BusinessUnitRow[] {
  return rows.filter((row) => row.compliantRate !== null).sort((a, b) => (b.compliantRate ?? 0) - (a.compliantRate ?? 0) || a.name.localeCompare(b.name))
}

export function byHours(rows: readonly BusinessUnitRow[]): BusinessUnitRow[] {
  return rows.filter((row) => row.hoursToClear !== null).sort((a, b) => (b.hoursToClear ?? 0) - (a.hoursToClear ?? 0) || a.name.localeCompare(b.name))
}

export function byHoursPerPerson(rows: readonly BusinessUnitRow[]): BusinessUnitRow[] {
  return rows.filter((row) => row.hoursPerNonCompliant !== null).sort((a, b) => (a.hoursPerNonCompliant ?? 0) - (b.hoursPerNonCompliant ?? 0) || a.name.localeCompare(b.name))
}

export type RateBand = 'none' | 'under5' | 'from5'

export function rateBand(row: BusinessUnitRow): RateBand | 'unknown' {
  if (row.compliantRate === null) return 'unknown'
  if (row.compliantRate === 0) return 'none'
  return row.compliantRate < 5 ? 'under5' : 'from5'
}
