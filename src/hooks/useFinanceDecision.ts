import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/api'
import { decideFinanceRequest } from '../services/finance-decision'
import type { FinanceDecisionKind, FinanceTarget } from '../services/types/finance'

export type DecisionProblem =
  | { kind: 'changed' }
  | { kind: 'forbidden' }
  | { kind: 'notFound' }
  | { kind: 'invalid' }
  | { kind: 'wait'; seconds: number }
  | { kind: 'failed' }

interface Attempt {
  signature: string
  key: string
}

interface Options {
  requestId: string
  target: FinanceTarget | null
  onChanged: () => void
}

export function problemOf(error: unknown): DecisionProblem {
  if (!(error instanceof ApiError)) return { kind: 'failed' }
  if (error.kind === 'conflict') return { kind: 'changed' }
  if (error.kind === 'forbidden') return { kind: 'forbidden' }
  if (error.kind === 'notFound') return { kind: 'notFound' }
  if (error.kind === 'invalid') return { kind: 'invalid' }
  if (error.kind === 'tooManyRequests') return { kind: 'wait', seconds: error.retryAfterSeconds ?? 1 }
  return { kind: 'failed' }
}

export function retryable(problem: DecisionProblem): boolean {
  return problem.kind === 'wait' || problem.kind === 'failed'
}

export function useFinanceDecision({ requestId, target, onChanged }: Options) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<DecisionProblem | null>(null)
  const attempt = useRef<Attempt | null>(null)
  const waitTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (waitTimer.current !== null) window.clearTimeout(waitTimer.current)
  }, [])

  const keyFor = (decision: FinanceDecisionKind, comment: string) => {
    const signature = `${decision}|${comment}`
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

  const submit = async (decision: FinanceDecisionKind, comment: string): Promise<boolean> => {
    if (!target) return false
    setBusy(true)
    setProblem(null)
    try {
      await decideFinanceRequest({ requestId, decision, comment, target, idempotencyKey: keyFor(decision, comment) })
      attempt.current = null
      return true
    } catch (error) {
      const failure = problemOf(error)
      if (!retryable(failure)) attempt.current = null
      if (failure.kind === 'changed') onChanged()
      if (failure.kind === 'wait') startWait(failure.seconds)
      setProblem(failure)
      return false
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    attempt.current = null
    setProblem(null)
  }

  return { busy, problem, submit, reset }
}
