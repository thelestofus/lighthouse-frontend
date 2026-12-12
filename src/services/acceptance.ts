import { dataSource, loadData } from './client'
import { fetchLatestAcceptanceRun } from './compliance-runs-api'
import type { AcceptanceCaseResultWire, AcceptanceRunWire, RunResultWire } from './types/compliance-api'
import type { AcceptanceCase, AcceptanceData, AcceptanceResult, AcceptanceRole, AcceptanceSummary } from './types/training-ops'

const RESULTS: Record<RunResultWire, AcceptanceResult> = { PASSED: 'Passed', FAILED: 'Failed', NOT_EXECUTED: 'Not executed' }
const ROLES: readonly string[] = ['Employee', 'Manager', 'Training', 'Finance']

function isRole(value: string): value is AcceptanceRole {
  return ROLES.includes(value)
}

function caseOf(item: AcceptanceCaseResultWire): AcceptanceCase {
  return {
    id: item.caseId,
    area: '',
    roles: item.role.split(/[,/]/).map((role) => role.trim()).filter(isRole),
    result: RESULTS[item.result] ?? 'Not executed',
    observed: item.observed,
    evidence: item.evidence,
  }
}

function dataOf(run: AcceptanceRunWire | null): AcceptanceData {
  if (!run) return { evaluatedOn: '', cases: [], reportColumns: [], run: null }
  return { evaluatedOn: run.executedAt.slice(0, 10), cases: run.cases.map(caseOf), reportColumns: [], run: { executedAt: run.executedAt, environment: run.environment } }
}

export async function getAcceptance(): Promise<AcceptanceData> {
  if (dataSource() === 'api') return dataOf(await fetchLatestAcceptanceRun())
  return loadData<AcceptanceData>('training/acceptance')
}

export function summarizeCases(cases: readonly AcceptanceCase[]): AcceptanceSummary {
  const count = (result: AcceptanceCase['result']) => cases.filter((c) => c.result === result).length
  return { total: cases.length, passed: count('Passed'), failed: count('Failed'), notExecuted: count('Not executed') }
}
