import { fromFixture } from './client'
import { getFinanceApprovalsData } from './finance-approvals'
import type { FinanceRequestDetail, FinanceRequestRecord } from './types/finance'

function getFinanceRequestRecord(): Promise<FinanceRequestRecord> {
  return fromFixture<FinanceRequestRecord>(() => import('./fixtures/finance/finance-request-detail.json') as Promise<{ default: FinanceRequestRecord }>)
}

export async function getFinanceRequestDetail(requestId: string): Promise<FinanceRequestDetail | null> {
  const [approvals, record] = await Promise.all([getFinanceApprovalsData(), getFinanceRequestRecord()])
  const row = approvals.rows.find((item) => item.id === requestId)
  if (!row) return null
  return { row, detail: record.requestId === requestId ? record : null }
}
