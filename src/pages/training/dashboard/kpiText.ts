import type { Formatter } from '../../../lib/format'
import type { DashboardKpi } from '../../../services/types/training-ops'
import { englishFormat } from './useEnglishFormat'

type Translate = (key: string, ...values: (string | number)[]) => string

const NO_DATA = 'N/A'

export function tileText(kpi: DashboardKpi, fmt: Formatter, t: Translate): string {
  if (kpi.value === null) return NO_DATA
  if (kpi.unit === 'hours') return fmt.duration(kpi.value)
  if (kpi.unit === 'records') return t('{0} records', fmt.integer(kpi.value))
  if (kpi.unit === 'percent') return englishFormat.percent(kpi.value)
  return kpi.key === 'part' ? englishFormat.integer(kpi.value) : fmt.integer(kpi.value)
}

export function panelBigText(kpi: DashboardKpi, fmt: Formatter, t: Translate): string {
  if (kpi.value === null) return NO_DATA
  if (kpi.unit === 'hours') return englishFormat.duration(kpi.value)
  if (kpi.unit === 'records') return t('{0} records', fmt.integer(kpi.value))
  if (kpi.unit === 'percent') return englishFormat.percent(kpi.value)
  return kpi.key === 'part' ? englishFormat.integer(kpi.value) : fmt.integer(kpi.value)
}
