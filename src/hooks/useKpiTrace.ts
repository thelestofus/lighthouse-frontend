import { getKpiTrace } from '../services/dashboard'
import { useResource } from './useResource'

export function useKpiTrace(kpi: string, businessUnit: string | null) {
  return useResource(() => getKpiTrace(kpi, businessUnit), `kpi-trace:${kpi}:${businessUnit ?? 'all'}`)
}
