import { useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { ApiError } from '../../services/api'

export function usePathMutation(onDone: (message: string) => void) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const run = async (save: () => Promise<string>) => {
    if (busy) return
    setBusy(true)
    setProblem('')
    try {
      onDone(await save())
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setProblem(t('The path or a course changed. Reload the catalogue and try again.'))
      else if (error instanceof ApiError && [400, 403, 404].includes(error.status)) setProblem(t('Check the selected path, person and deadline.'))
      else setProblem(t('Could not confirm the change. Reload the paths before trying again.'))
    } finally {
      setBusy(false)
    }
  }

  return { busy, problem, run }
}
