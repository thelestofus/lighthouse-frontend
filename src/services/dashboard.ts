import { fetchDashboard, fetchKpiTrace } from './dashboard-api'
import { dataSource, fromFixture } from './client'
import type { DashboardData, DashboardFixture, DashboardScope, KpiTrace } from './types/training-ops'

async function fixtureDashboard(scope: DashboardScope): Promise<DashboardData> {
  const { scopes, ...rest } = await fromFixture<DashboardFixture>(() => import('./fixtures/training/dashboard.json') as Promise<{ default: DashboardFixture }>)
  return { ...rest, scope: scopes[scope] }
}

export function getDashboard(scope: DashboardScope = 'all'): Promise<DashboardData> {
  return dataSource() === 'api' ? fetchDashboard(scope) : fixtureDashboard(scope)
}

export function scopeFromText(text: string): DashboardScope | null {
  return /cacib/i.test(text) ? 'cacib' : null
}

export function tracesAvailable(): boolean {
  return dataSource() === 'api'
}

export function getKpiTrace(kpi: string, businessUnit: string | null): Promise<KpiTrace> {
  return fetchKpiTrace(kpi, businessUnit)
}
