import { ApiError } from '../services/api'

export type LearningProblem =
  | { kind: 'invalid'; detail: string }
  | { kind: 'tooLarge' }
  | { kind: 'forbidden' }
  | { kind: 'notFound' }
  | { kind: 'conflict' }
  | { kind: 'wait'; seconds: number }
  | { kind: 'timeout' }
  | { kind: 'failed' }

const GATEWAY_TIMEOUT = 504

export function learningProblemOf(error: unknown): LearningProblem {
  if (!(error instanceof ApiError)) return { kind: 'failed' }
  if (error.status === GATEWAY_TIMEOUT) return { kind: 'timeout' }
  if (error.kind === 'invalid') return { kind: 'invalid', detail: error.detail }
  if (error.kind === 'tooLarge') return { kind: 'tooLarge' }
  if (error.kind === 'forbidden') return { kind: 'forbidden' }
  if (error.kind === 'notFound') return { kind: 'notFound' }
  if (error.kind === 'conflict') return { kind: 'conflict' }
  if (error.kind === 'tooManyRequests') return { kind: 'wait', seconds: error.retryAfterSeconds ?? 1 }
  return { kind: 'failed' }
}
