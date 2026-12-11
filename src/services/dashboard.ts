import { fromFixture } from './client'
import type { DashboardData, DashboardScope } from './types/training-ops'

export function getDashboard(): Promise<DashboardData> {
  return fromFixture<DashboardData>(() => import('./fixtures/training/dashboard.json') as Promise<{ default: DashboardData }>)
}

export function scopeFromText(text: string): DashboardScope | null {
  return /cacib/i.test(text) ? 'cacib' : null
}
