import type { StateKey } from '../components/StateBadge/StateBadge'
import type { UnitPerson } from '../services/types/people'

const EMPLOYEE_TYPES: Readonly<Record<string, string>> = { KLx_Int: 'Internal', KLx_Ext: 'External' }
const STATE_RANK: Partial<Record<StateKey, number>> = { 'Non-Compliant': 1, 'At Risk': 2, Compliant: 3, Unresolved: 4, 'Not Applicable': 5 }

export function employeeType(category: string | null): string | null {
  return category === null ? null : (EMPLOYEE_TYPES[category] ?? category)
}

export function stateRank(state: StateKey): number {
  return STATE_RANK[state] ?? 9
}

export function presentStates(rows: readonly UnitPerson[]): StateKey[] {
  return [...new Set(rows.map((row) => row.state))].sort((a, b) => stateRank(a) - stateRank(b))
}
