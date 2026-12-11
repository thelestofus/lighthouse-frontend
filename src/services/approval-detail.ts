import { fromFixture } from './client'
import { getApprovalsData } from './approvals'
import { getTeamData } from './team'
import type { ApprovalDetailRecord, ApprovalDetailView } from './types/manager'

function getApprovalRecord(): Promise<ApprovalDetailRecord> {
  return fromFixture<ApprovalDetailRecord>(() => import('./fixtures/manager/approval-detail.json') as Promise<{ default: ApprovalDetailRecord }>)
}

export async function getApprovalDetail(requestId: string): Promise<ApprovalDetailView | null> {
  const [approvals, team, record] = await Promise.all([getApprovalsData(), getTeamData(), getApprovalRecord()])
  const request = approvals.rows.find((row) => row.id === requestId)
  if (!request) return null
  const detail = record.requestId === requestId ? record : null
  return {
    request,
    requester: detail ? (team.rows.find((row) => row.id === detail.personId) ?? null) : null,
    detail,
    reachesFinance: request.cost.amount > 0,
  }
}
