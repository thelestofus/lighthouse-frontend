import { useState } from 'react'
import type { RulesActions } from '../../../hooks/useRulesActions'
import type { RulesData } from '../../../services/types/training-ops'

export type FrequencyFlash = 'saved' | 'restored'

export function useFrequencyForm(data: RulesData, actions: RulesActions) {
  const [value, setValue] = useState(data.notification.value)
  const [saved, setSaved] = useState(data.notification.value)
  const [flash, setFlash] = useState<FrequencyFlash | null>(null)

  const adopt = (next: string) => {
    setValue(next)
    setSaved(next)
  }
  const save = async () => {
    if (!(await actions.saveFrequency(value))) return
    setSaved(value)
    setFlash('saved')
  }
  const restore = async () => {
    if (!(await actions.restoreFrequency())) return
    adopt(data.defaults.notification)
    setFlash('restored')
  }

  return { value, saved, flash, changed: value !== saved, setValue, save, restore, adopt }
}
