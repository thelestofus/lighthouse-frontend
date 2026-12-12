import type { KpiNarrativeFacts } from '../services/types/insights'
import type { DashboardKpi, DashboardScope } from '../services/types/training-ops'

const MAX_ROWS = 20

function peopleOf(scope: DashboardScope): string {
  if (scope.personId !== undefined) return 'One person'
  if (scope.category === 'KLx_Int') return 'Internal employees'
  if (scope.category === 'KLx_Ext') return 'External employees'
  return 'Internal and external employees'
}

export function scopeFact(scope: DashboardScope): string {
  return `${scope.businessUnit ?? 'All business units'} · ${peopleOf(scope)}`
}

export function kpiNarrativeFacts(kpi: DashboardKpi, value: string, rows: { label: string; value: string }[], scope: DashboardScope, period: string): KpiNarrativeFacts {
  return { kpi: { title: kpi.title, value, how: kpi.how }, rows: rows.slice(0, MAX_ROWS), scope: scopeFact(scope), period }
}
