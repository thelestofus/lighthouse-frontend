import { useEffect, useRef, useState } from 'react'
import { reminderDifferencesOf } from '../services/reminder-differences'
import type { ReminderDifference } from '../services/reminder-differences'
import { sendReminder } from '../services/reminders'
import type { ReminderDraft } from '../services/types/ask'
import { problemOf, retryable } from './useFinanceDecision'
import type { DecisionProblem } from './useFinanceDecision'

interface Attempt {
  signature: string
  key: string
}

export function useReminderSend() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<DecisionProblem | null>(null)
  const [differences, setDifferences] = useState<ReminderDifference[]>([])
  const attempt = useRef<Attempt | null>(null)
  const waitTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (waitTimer.current !== null) window.clearTimeout(waitTimer.current)
  }, [])

  const keyFor = (draft: ReminderDraft) => {
    const signature = JSON.stringify(draft)
    if (attempt.current?.signature !== signature) attempt.current = { signature, key: crypto.randomUUID() }
    return attempt.current.key
  }

  const startWait = (seconds: number) => {
    if (waitTimer.current !== null) window.clearTimeout(waitTimer.current)
    waitTimer.current = window.setTimeout(() => {
      waitTimer.current = null
      setProblem(null)
    }, seconds * 1000)
  }

  const submit = async (draft: ReminderDraft): Promise<boolean> => {
    setBusy(true)
    setProblem(null)
    setDifferences([])
    try {
      await sendReminder({ draft, idempotencyKey: keyFor(draft) })
      attempt.current = null
      return true
    } catch (error) {
      const failure = problemOf(error)
      if (!retryable(failure)) attempt.current = null
      if (failure.kind === 'wait') startWait(failure.seconds)
      setProblem(failure)
      setDifferences(reminderDifferencesOf(error))
      return false
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    attempt.current = null
    setProblem(null)
    setDifferences([])
  }

  return { busy, problem, differences, submit, reset }
}
