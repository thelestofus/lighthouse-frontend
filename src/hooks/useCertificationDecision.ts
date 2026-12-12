import { useRef, useState } from 'react'
import { decideCertification } from '../services/certification-decision'
import type { CertificationDecisionKind } from '../services/certification-decision'
import { problemOf, retryable } from './useFinanceDecision'
import type { DecisionProblem } from './useFinanceDecision'

interface Attempt {
  signature: string
  key: string
}

interface Options {
  certificationId: string
  version: number
  onChanged: () => void
}

export function useCertificationDecision({ certificationId, version, onChanged }: Options) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<DecisionProblem | null>(null)
  const attempt = useRef<Attempt | null>(null)
  const waitTimer = useRef<number | null>(null)

  const keyFor = (decision: CertificationDecisionKind, comment: string) => {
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

  const submit = async (decision: CertificationDecisionKind, comment: string): Promise<boolean> => {
    setBusy(true)
    setProblem(null)
    try {
      await decideCertification({ certificationId, decision, comment, expectedVersion: version, idempotencyKey: keyFor(decision, comment) })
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
