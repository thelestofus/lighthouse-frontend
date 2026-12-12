import { apiFetch } from './api'
import { afterLatency, dataSource } from './client'
import type { FinanceDecisionKind, FinanceTarget } from './types/finance'

export interface FinanceDecisionCommand {
  requestId: string
  decision: FinanceDecisionKind
  comment: string
  target: FinanceTarget
  idempotencyKey: string
}

async function postDecision(command: FinanceDecisionCommand): Promise<void> {
  await apiFetch(`/api/learning/requests/${encodeURIComponent(command.requestId)}/decisions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': command.idempotencyKey },
    body: JSON.stringify({
      decision: command.decision,
      comment: command.comment,
      expectedStage: command.target.stage,
      expectedVersion: command.target.version,
    }),
  })
}

export function decideFinanceRequest(command: FinanceDecisionCommand): Promise<void> {
  if (dataSource() === 'api') return postDecision(command)
  return afterLatency(undefined)
}
