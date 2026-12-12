import { COMPANY_SCOPE, cacheKey } from '../lib/dashboardScope'
import { getDashboard } from '../services/dashboard'
import type { DashboardScope } from '../services/types/training-ops'
import { useResource } from './useResource'

export function useDashboard(scope: DashboardScope = COMPANY_SCOPE) {
  return useResource(() => getDashboard(scope), `dashboard:${cacheKey(scope)}`)
}
