import { loadReports } from '../services/analytics-reports'
import type { ReportId, ReportRange } from '../services/types/analytics'
import { useResource } from './useResource'

export function useAnalyticsReports(ids: readonly ReportId[], range: ReportRange | null) {
  const period = range ? `${range.from}..${range.to}` : 'all'
  return useResource(() => loadReports(ids, range), `analytics:${ids.join(',')}:${period}`)
}
