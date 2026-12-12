import { useCallback, useState } from 'react'
import { learningProblemOf } from './learningProblem'
import type { LearningProblem } from './learningProblem'

export function useLearningAction<Args extends unknown[]>(run: (...args: Args) => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<LearningProblem | null>(null)

  const submit = async (...args: Args): Promise<boolean> => {
    setBusy(true)
    setProblem(null)
    try {
      await run(...args)
      return true
    } catch (error) {
      setProblem(learningProblemOf(error))
      return false
    } finally {
      setBusy(false)
    }
  }

  const reset = useCallback(() => setProblem(null), [])

  return { busy, problem, submit, reset }
}
