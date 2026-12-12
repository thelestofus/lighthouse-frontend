import { useMemo } from 'react'
import { syncSummaryFacts } from '../lib/syncFacts'
import { dataSource } from '../services/client'
import type { SyncData } from '../services/types/training-ops'
import { useInsight } from './useInsight'

export function useSyncSummary(data: SyncData) {
  const { syncId, result } = data
  const facts = useMemo(() => (dataSource() === 'api' && syncId !== undefined && result.insight === null ? syncSummaryFacts(result) : null), [syncId, result])
  const summary = useInsight('sync-summary', facts, syncId ?? '')
  return { summary, active: facts !== null }
}
