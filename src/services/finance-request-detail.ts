import { ApiError } from './api'
import { dataSource, loadData } from './client'
import { getFinanceApprovalsData } from './finance-approvals'
import { financeRecordFromApi, financeRequestFromApi, financeRowFromApi, financeTargetFromApi } from './finance-api'
import type { FinanceRequestDetail, FinanceRequestRecord } from './types/finance'

function getFinanceRequestRecord(): Promise<FinanceRequestRecord> {
  return loadData<FinanceRequestRecord>('finance/finance-request-detail')
}

async function getFinanceRequestDetailFromApi(requestId: string): Promise<FinanceRequestDetail | null> {
  try {
    const request = await financeRequestFromApi(requestId)
    return { row: financeRowFromApi(request), detail: financeRecordFromApi(request), target: financeTargetFromApi(request) }
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

export async function getFinanceRequestDetail(requestId: string): Promise<FinanceRequestDetail | null> {
  if (dataSource() === 'api') return getFinanceRequestDetailFromApi(requestId)
  const [approvals, record] = await Promise.all([getFinanceApprovalsData(), getFinanceRequestRecord()])
  const row = approvals.rows.find((item) => item.id === requestId)
  if (!row) return null
  return { row, detail: record.requestId === requestId ? record : null, target: null }
}
