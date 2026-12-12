import { useCallback, useState } from 'react'
import { restoreRules, saveRules } from '../services/rules'

export interface RulesActions {
  busy: boolean
  failed: boolean
  save: (values: Readonly<Record<string, number>>) => Promise<boolean>
  restore: () => Promise<boolean>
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
    save: (values) => run(() => saveRules(values)),
    restore: () => run(restoreRules),
  }
}
