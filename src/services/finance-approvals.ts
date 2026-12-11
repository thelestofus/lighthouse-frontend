import { fromFixture } from './client'
import type { FinanceApprovals, FinanceApprovalsData } from './types/finance'

export function getFinanceApprovalsData(): Promise<FinanceApprovalsData> {
  return fromFixture<FinanceApprovalsData>(() => import('./fixtures/finance/finance-approvals.json') as Promise<{ default: FinanceApprovalsData }>)
}

export async function getFinanceApprovals(): Promise<FinanceApprovals> {
  const data = await getFinanceApprovalsData()
  const approved = data.rows.filter((row) => row.decision === 'Approved')
  const currency = approved[0]?.cost.currency ?? 'EUR'
  return {
    ...data,
    decidedApproved: approved.length,
    decidedTotal: { amount: approved.reduce((sum, row) => sum + row.cost.amount, 0), currency },
    decidedDates: [...new Set(approved.map((row) => row.decided))].sort(),
  }
}
