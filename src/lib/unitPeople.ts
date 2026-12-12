import type { StateKey } from '../components/StateBadge/StateBadge'
import type { UnitPerson } from '../services/types/people'

const EMPLOYEE_TYPES: Readonly<Record<string, string>> = { KLx_Int: 'Internal', KLx_Ext: 'External' }
const STATE_RANK: Partial<Record<StateKey, number>> = { 'Non-Compliant': 1, 'At Risk': 2, Compliant: 3, Unresolved: 4, 'Not Applicable': 5 }
const CONFORMING_STATES: readonly StateKey[] = ['Compliant', 'At Risk']
const DETERMINABLE_STATES: readonly StateKey[] = ['Compliant', 'At Risk', 'Non-Compliant']

export const CONFORMING = 'conforming'
export const UNDETERMINED = 'undetermined'

export type PeopleStateFilter = StateKey | typeof CONFORMING | typeof UNDETERMINED

export function employeeType(category: string | null): string | null {
  return category === null ? null : (EMPLOYEE_TYPES[category] ?? category)
}

export function stateRank(state: StateKey): number {
  return STATE_RANK[state] ?? 9
}

export function presentStates(rows: readonly UnitPerson[]): StateKey[] {
  return [...new Set(rows.map((row) => row.state))].sort((a, b) => stateRank(a) - stateRank(b))
}

export function matchesStateFilter(state: StateKey, wanted: string): boolean {
  if (wanted === CONFORMING) return CONFORMING_STATES.includes(state)
  if (wanted === UNDETERMINED) return !DETERMINABLE_STATES.includes(state)
  return state === wanted
}

export function hasStateFilterRows(rows: readonly UnitPerson[], wanted: string): boolean {
  return rows.some((row) => matchesStateFilter(row.state, wanted))
}
