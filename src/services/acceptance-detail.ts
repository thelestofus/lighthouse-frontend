import { loadData, dataSource } from './client'
import { getAcceptance } from './acceptance'
import type { AcceptanceCase, AcceptanceDetail, AcceptanceDetailFixture } from './types/training-ops'

const CASE_ID = /^AT(0[1-9]|1[0-7])$/

function loadFixture(): Promise<AcceptanceDetailFixture> {
  return loadData<AcceptanceDetailFixture>('training/acceptance-detail')
}

function notExecuted(caseId: string): AcceptanceCase {
  return { id: caseId, area: '', roles: [], result: 'Not executed', observed: '' }
}

async function getAcceptanceDetailFromRun(caseId: string): Promise<AcceptanceDetail | null> {
  const run = await getAcceptance()
  const found = run.cases.find((c) => c.id === caseId)
  if (found) return { summary: found, detail: null }
  return CASE_ID.test(caseId) ? { summary: notExecuted(caseId), detail: null } : null
}

export async function getAcceptanceDetail(caseId: string): Promise<AcceptanceDetail | null> {
  if (dataSource() === 'api') return getAcceptanceDetailFromRun(caseId)
  const [list, fixture] = await Promise.all([getAcceptance(), loadFixture()])
  const summary = list.cases.find((c) => c.id === caseId)
  if (!summary) return null
  const { id, ...body } = fixture
  return { summary, detail: id === caseId ? body : null }
}
