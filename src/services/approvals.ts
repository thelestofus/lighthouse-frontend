import { fromFixture } from './client'
import type { Approvals, ApprovalsData } from './types/manager'

export function getApprovalsData(): Promise<ApprovalsData> {
  return fromFixture<ApprovalsData>(() => import('./fixtures/manager/approvals.json') as Promise<{ default: ApprovalsData }>)
}

export async function getApprovals(): Promise<Approvals> {
  const data = await getApprovalsData()
  const waitingRows = data.rows.filter((row) => row.bucket === 'wait')
  const sentDates = waitingRows.map((row) => row.sent).sort()
  return {
    ...data,
    waiting: waitingRows.length,
    decided: data.rows.length - waitingRows.length,
    oldestWaitingSince: sentDates[0] ?? null,
  }
}
