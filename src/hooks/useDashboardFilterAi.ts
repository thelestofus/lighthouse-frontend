import { useCallback, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { scopeFromAi } from '../lib/dashboardScope'
import type { ScopeReading } from '../lib/dashboardScope'
import { dataSource } from '../services/client'
import { requestInsight } from '../services/insights'

export function useDashboardFilterAi() {
  const { lang } = useI18n()
  const enabled = dataSource() === 'api'
  const [pending, setPending] = useState(false)

  const read = useCallback(
    async (text: string, businessUnits: readonly string[], referenceDate: string): Promise<ScopeReading | null> => {
      if (!enabled || text.trim() === '') return null
      setPending(true)
      try {
        const reading = await requestInsight('dashboard-filter', { text: text.trim(), businessUnits: [...businessUnits], referenceDate }, lang)
        const scope = scopeFromAi(reading, businessUnits, referenceDate)
        return scope.kind === 'unknown' ? null : scope
      } catch {
        return null
      } finally {
        setPending(false)
      }
    },
    [enabled, lang],
  )

  return { enabled, pending, read }
}
