import { apiFetch } from './api'

export type Verdict = 'up' | 'down'

export type VerdictReason = 'wrong_data' | 'misunderstood' | 'incomplete' | 'slow'

export const VERDICT_REASONS: readonly VerdictReason[] = ['wrong_data', 'misunderstood', 'incomplete', 'slow']

export async function rateAnswer(turnId: string, verdict: Verdict, reason?: VerdictReason): Promise<void> {
  await apiFetch(`/api/learning/assistant/turns/${encodeURIComponent(turnId)}/feedback`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reason ? { verdict, reason } : { verdict }),
  })
}
