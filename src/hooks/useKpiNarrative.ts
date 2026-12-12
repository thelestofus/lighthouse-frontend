import { useMemo } from 'react'
import { useI18n } from '../i18n/useI18n'
import { scopeKey } from '../lib/dashboardScope'
import { kpiNarrativeFacts } from '../lib/kpiFacts'
import { panelBigText } from '../pages/training/dashboard/kpiText'
import { englishFormat } from '../pages/training/dashboard/useEnglishFormat'
import { dataSource } from '../services/client'
import type { DashboardKpi, DashboardScope } from '../services/types/training-ops'
import { useInsight } from './useInsight'

export function useKpiNarrative(kpi: DashboardKpi, scope: DashboardScope, period: string) {
  const { t, fmt } = useI18n()
  const facts = useMemo(() => {
    if (dataSource() !== 'api' || kpi.narrative !== null || kpi.value === null) return null
    const rows = kpi.rows.map((row) => ({ label: row.label, value: row.digits > 0 ? englishFormat.duration(row.value) : englishFormat.number(row.value, row.digits) }))
    return kpiNarrativeFacts(kpi, panelBigText(kpi, fmt, t), rows, scope, period)
  }, [kpi, scope, period, fmt, t])
  const narrative = useInsight('kpi-narrative', facts, `${kpi.key}:${scopeKey(scope)}:${period}`)
  return { narrative, active: facts !== null }
}
