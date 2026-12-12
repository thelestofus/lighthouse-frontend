import { useCallback, useState } from 'react'
import { runSync } from '../services/sync'
import type { SyncData } from '../services/types/training-ops'
import { syncProblemOf } from './syncProblem'
import type { SyncProblem } from './syncProblem'

export interface SyncRun {
  busy: boolean
  problem: SyncProblem | null
  result: SyncData | null
  run: () => void
}

export function useSyncRun(): SyncRun {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<SyncProblem | null>(null)
  const [result, setResult] = useState<SyncData | null>(null)

  const run = useCallback(() => {
    setBusy(true)
    setProblem(null)
    runSync()
      .then(setResult, (error: unknown) => setProblem(syncProblemOf(error)))
      .finally(() => setBusy(false))
  }, [])

  return { busy, problem, result, run }
}
