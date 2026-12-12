import { apiFetch } from './api'
import { afterLatency, dataSource } from './client'

export type CertificationDecisionKind = 'VALIDATE' | 'REJECT'

export interface CertificationDecisionCommand {
  certificationId: string
  decision: CertificationDecisionKind
  comment: string
  expectedVersion: number
  idempotencyKey: string
}

async function postDecision(command: CertificationDecisionCommand): Promise<void> {
  await apiFetch(`/api/learning/certifications/${encodeURIComponent(command.certificationId)}/decisions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': command.idempotencyKey },
    body: JSON.stringify({ decision: command.decision, comment: command.comment, expectedVersion: command.expectedVersion }),
  })
}

export function decideCertification(command: CertificationDecisionCommand): Promise<void> {
  if (dataSource() === 'api') return postDecision(command)
  return afterLatency(undefined)
}
