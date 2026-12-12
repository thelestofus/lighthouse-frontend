import { getDashboard } from '../services/dashboard'
import type { DashboardScope } from '../services/types/training-ops'
import { useResource } from './useResource'

export function useDashboard(scope: DashboardScope = 'all') {
  return useResource(() => getDashboard(scope), `dashboard:${scope}`)
}
