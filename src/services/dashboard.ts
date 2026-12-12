import { fetchDashboard, fetchKpiTrace } from './dashboard-api'
import { COMPANY_SCOPE, scopeKey } from '../lib/dashboardScope'
import type { TraceScope } from '../lib/dashboardScope'
import { dataSource, fromFixture } from './client'
import type { DashboardData, DashboardFixture, DashboardScope, DateRange, KpiTrace } from './types/training-ops'

const FIXTURE_UNIT = 'CACIB'

async function fixtureDashboard(scope: DashboardScope): Promise<DashboardData> {
  const { scopes, ...rest } = await fromFixture<DashboardFixture>(() => import('./fixtures/training/dashboard.json') as Promise<{ default: DashboardFixture }>)
  const key = scopeKey(scope)
  const found = scope.period === null ? scopes[key] : undefined
  if (!found) throw new Error(`The demo data has no ${key} scope`)
  return { ...rest, reportingInterval: rest.interval, scope: found, filterable: { businessUnits: [FIXTURE_UNIT], population: false, period: false } }
}

export function getDashboard(scope: DashboardScope = COMPANY_SCOPE): Promise<DashboardData> {
  return dataSource() === 'api' ? fetchDashboard(scope) : fixtureDashboard(scope)
}

export function tracesAvailable(): boolean {
  return dataSource() === 'api'
}

export function getKpiTrace(kpi: string, scope: TraceScope | null, period: DateRange | null = null): Promise<KpiTrace> {
  return fetchKpiTrace(kpi, scope, period)
}
