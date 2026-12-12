import { loadData } from './client'
import type { AcceptanceCase, AcceptanceData, AcceptanceSummary } from './types/training-ops'

export function getAcceptance(): Promise<AcceptanceData> {
  return loadData<AcceptanceData>('training/acceptance')
}

export function summarizeCases(cases: readonly AcceptanceCase[]): AcceptanceSummary {
  const count = (result: AcceptanceCase['result']) => cases.filter((c) => c.result === result).length
  return { total: cases.length, passed: count('Passed'), failed: count('Failed'), notExecuted: count('Not executed') }
}
