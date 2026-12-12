import { useCallback, useState } from 'react'
import { downloadSyncFile } from '../services/sync'
import type { SyncFile } from '../services/sync'
import { syncProblemOf } from './syncProblem'
import type { SyncProblem } from './syncProblem'

export interface SyncDownload {
  busy: boolean
  problem: SyncProblem | null
  download: (file: SyncFile) => Promise<boolean>
  reset: () => void
}

export function useSyncDownload(syncId: string | undefined): SyncDownload {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<SyncProblem | null>(null)

  const download = useCallback(
    async (file: SyncFile) => {
      if (syncId === undefined) return true
      setBusy(true)
      setProblem(null)
      try {
        await downloadSyncFile(syncId, file)
        return true
      } catch (error) {
        setProblem(syncProblemOf(error))
        return false
      } finally {
        setBusy(false)
      }
    },
    [syncId],
  )

  const reset = useCallback(() => setProblem(null), [])

  return { busy, problem, download, reset }
}
