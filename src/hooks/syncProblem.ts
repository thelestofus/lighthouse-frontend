import { ApiError } from '../services/api'
import { problemOf } from './useFinanceDecision'
import type { DecisionProblem } from './useFinanceDecision'

export type SyncProblem = DecisionProblem | { kind: 'timeout' }

const GATEWAY_TIMEOUT = 504

export function syncProblemOf(error: unknown): SyncProblem {
  return error instanceof ApiError && error.status === GATEWAY_TIMEOUT ? { kind: 'timeout' } : problemOf(error)
}
