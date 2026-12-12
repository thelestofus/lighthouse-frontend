import { dataSource, loadData } from './client'
import { financeApprovalsFromApi } from './finance-api'
import type { FinanceApprovals, FinanceApprovalsData } from './types/finance'

export function getFinanceApprovalsData(): Promise<FinanceApprovalsData> {
  if (dataSource() === 'api') return financeApprovalsFromApi()
  return loadData<FinanceApprovalsData>('finance/finance-approvals')
}

export async function getFinanceApprovals(): Promise<FinanceApprovals> {
  const data = await getFinanceApprovalsData()
  const approved = data.rows.filter((row) => row.decision === 'Approved')
  const currency = approved[0]?.cost.currency ?? 'EUR'
  return {
    ...data,
    pending: data.pending ?? [],
    decidedApproved: approved.length,
    decidedTotal: { amount: approved.reduce((sum, row) => sum + row.cost.amount, 0), currency },
    decidedDates: [...new Set(approved.flatMap((row) => (row.decided ? [row.decided] : [])))].sort(),
  }
}
