import { apiFetch } from './api'
import type { FinanceDecisionKind, FinanceTarget } from './types/finance'

export interface RequestDecisionCommand {
  requestId: string
  decision: FinanceDecisionKind
  comment: string
  target: FinanceTarget
  idempotencyKey: string
}

export async function postRequestDecision(command: RequestDecisionCommand): Promise<void> {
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
