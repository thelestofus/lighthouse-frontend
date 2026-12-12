import { COMPANY_SCOPE, cacheKey } from '../lib/dashboardScope'
import { getDashboard } from '../services/dashboard'
import type { DashboardScope } from '../services/types/training-ops'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export function useDashboard(scope: DashboardScope = COMPANY_SCOPE) {
  const { scenarioId } = useSelectedScenario()
  return useResource(() => getDashboard(scope), `dashboard:${scenarioId ?? 'baseline'}:${cacheKey(scope)}`)
}
