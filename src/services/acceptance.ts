import { fromFixture } from './client'
import type { AcceptanceCase, AcceptanceData, AcceptanceSummary } from './types/training-ops'

export function getAcceptance(): Promise<AcceptanceData> {
  return fromFixture<AcceptanceData>(() => import('./fixtures/training/acceptance.json') as Promise<{ default: AcceptanceData }>)
}

export function summarizeCases(cases: readonly AcceptanceCase[]): AcceptanceSummary {
  const count = (result: AcceptanceCase['result']) => cases.filter((c) => c.result === result).length
  return { total: cases.length, passed: count('Passed'), failed: count('Failed'), notExecuted: count('Not executed') }
}
