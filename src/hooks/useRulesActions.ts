import { useCallback, useState } from 'react'
import { addTestCopy, restoreNotification, restoreRules, saveNotification, saveRules } from '../services/rules'
import type { ScenarioSubmission } from '../services/types/training-ops'

export interface RulesActions {
  busy: boolean
  failed: boolean
  save: (submission: ScenarioSubmission) => Promise<boolean>
  restore: (scenarioId: string | null) => Promise<boolean>
  saveFrequency: (option: string) => Promise<boolean>
  restoreFrequency: () => Promise<boolean>
  createCopy: () => Promise<boolean>
}

export function useRulesActions(onChanged: () => void): RulesActions {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const run = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      setBusy(true)
      setFailed(false)
      try {
        await action()
        onChanged()
        return true
      } catch {
        setFailed(true)
        return false
      } finally {
        setBusy(false)
      }
    },
    [onChanged],
  )

  return {
    busy,
    failed,
    save: (submission) => run(() => saveRules(submission)),
    restore: (scenarioId) => run(() => restoreRules(scenarioId)),
    saveFrequency: (option) => run(() => saveNotification(option)),
    restoreFrequency: () => run(restoreNotification),
    createCopy: () => run(addTestCopy),
  }
}
