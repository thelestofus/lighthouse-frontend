import type { TraceScope } from '../lib/dashboardScope'
import { getKpiTrace } from '../services/dashboard'
import type { DateRange } from '../services/types/training-ops'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export function useKpiTrace(kpi: string, scope: TraceScope | null, period: DateRange | null = null) {
  const { scenarioId } = useSelectedScenario()
  const periodKey = period ? `${period.from}..${period.to}` : 'reporting'
  return useResource(() => getKpiTrace(kpi, scope, period), `kpi-trace:${scenarioId ?? 'baseline'}:${kpi}:${scope ? `${scope.type}:${scope.key}` : 'all'}:${periodKey}`)
}
