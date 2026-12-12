import { todayIso } from './api-pages'
import { approvalDetailFromApi } from './approvals-api'
import { getApprovalsData } from './approvals'
import { dataSource, loadData } from './client'
import { getTeamData } from './team'
import { fetchTrainingRequest } from './training-request-api'
import type { ApprovalDetailRecord, ApprovalDetailView } from './types/manager'

function getApprovalRecord(): Promise<ApprovalDetailRecord> {
  return loadData<ApprovalDetailRecord>('manager/approval-detail')
}

async function getApprovalDetailFromApi(requestId: string): Promise<ApprovalDetailView | null> {
  const request = await fetchTrainingRequest(requestId)
  if (!request) return null
  const team = await getTeamData()
  return approvalDetailFromApi(request, team.rows.find((row) => row.id === request.personId) ?? null, todayIso())
}

export async function getApprovalDetail(requestId: string): Promise<ApprovalDetailView | null> {
  if (dataSource() === 'api') return getApprovalDetailFromApi(requestId)
  const [approvals, team, record] = await Promise.all([getApprovalsData(), getTeamData(), getApprovalRecord()])
  const request = approvals.rows.find((row) => row.id === requestId)
  if (!request) return null
  const detail = record.requestId === requestId ? record : null
  return {
    request,
    requester: detail ? (team.rows.find((row) => row.id === detail.personId) ?? null) : null,
    detail,
    reachesFinance: request.cost.amount > 0,
    target: request.bucket === 'wait' ? { stage: 'MANAGER', version: 0 } : null,
    steps: null,
    decisions: [],
  }
}
