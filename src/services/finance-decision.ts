import { afterLatency, dataSource } from './client'
import { postRequestDecision } from './request-decision'
import type { RequestDecisionCommand } from './request-decision'

export function decideFinanceRequest(command: RequestDecisionCommand): Promise<void> {
  if (dataSource() === 'api') return postRequestDecision(command)
  return afterLatency(undefined)
}
