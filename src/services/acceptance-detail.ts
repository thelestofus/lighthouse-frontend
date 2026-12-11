import { fromFixture } from './client'
import { getAcceptance } from './acceptance'
import type { AcceptanceDetail, AcceptanceDetailFixture } from './types/training-ops'

function loadFixture(): Promise<AcceptanceDetailFixture> {
  return fromFixture<AcceptanceDetailFixture>(() => import('./fixtures/training/acceptance-detail.json') as Promise<{ default: AcceptanceDetailFixture }>)
}

export async function getAcceptanceDetail(caseId: string): Promise<AcceptanceDetail | null> {
  const [list, fixture] = await Promise.all([getAcceptance(), loadFixture()])
  const summary = list.cases.find((c) => c.id === caseId)
  if (!summary) return null
  const { id, ...body } = fixture
  return { summary, detail: id === caseId ? body : null }
}
