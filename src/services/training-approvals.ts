import { dataSource, loadData } from './client'
import { fetchTrainingApprovalsData } from './training-request-api'
import type {
  NextStep,
  RequestStateKey,
  RequestStatus,
  TrainingApprovalRow,
  TrainingApprovals,
  TrainingApprovalsData,
  TrainingRequestRecord,
} from './types/training-admin'

const MS_PER_DAY = 86_400_000

const STATUS_ORDER: RequestStatus[] = [
  'Waiting for Manager',
  'Waiting for Training',
  'Waiting for Finance',
  'Approved',
  'Rejected by Manager',
  'Rejected by Training',
  'Rejected by Finance',
]

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / MS_PER_DAY)
}

export function stateKeyOf(status: RequestStatus): RequestStateKey {
  if (status.startsWith('Rejected')) return 'Rejected'
  return status === 'Approved' ? 'Approved' : 'Pending'
}

export function nextStepOf(record: TrainingRequestRecord): NextStep {
  const paid = record.costEur > 0
  if (record.closedOn) return { key: 'Closed', closedOn: record.closedOn }
  if (record.status === 'Waiting for Manager') return { key: paid ? 'Then Training and Finance' : 'Then Training', closedOn: null }
  if (record.status === 'Waiting for Training') return { key: paid ? 'Then Finance' : 'Final step, free', closedOn: null }
  return { key: 'Final step', closedOn: null }
}

export function toApprovalRow(record: TrainingRequestRecord, referenceDate: string): TrainingApprovalRow {
  return {
    ...record,
    kind: record.costEur > 0 ? 'Paid' : 'Free',
    stateKey: stateKeyOf(record.status),
    waitingDays: record.waitingSince ? daysBetween(record.waitingSince, referenceDate) : null,
    next: nextStepOf(record),
    decidable: record.status === 'Waiting for Training',
  }
}

function sortedUnits(rows: TrainingApprovalRow[]): string[] {
  return [...new Set(rows.map((row) => row.businessUnit))].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
}

export function getTrainingApprovalsData(): Promise<TrainingApprovalsData> {
  return dataSource() === 'api' ? fetchTrainingApprovalsData() : loadData<TrainingApprovalsData>('training/training-approvals')
}

export async function getTrainingApprovals(): Promise<TrainingApprovals> {
  const data = await getTrainingApprovalsData()
  const rows = data.requests.map((record) => toApprovalRow(record, data.referenceDate))
  const waiting = rows.filter((row) => row.decidable)
  const dates = waiting.map((row) => row.waitingSince ?? '').sort()
  return {
    referenceDate: data.referenceDate,
    rows,
    waiting,
    waitingCount: waiting.length,
    waitingPaidCount: waiting.filter((row) => row.kind === 'Paid').length,
    oldestWaitingSince: dates[0] ?? null,
    allSameWaitingSince: new Set(dates).size <= 1,
    statuses: STATUS_ORDER.filter((status) => rows.some((row) => row.status === status)),
    businessUnits: { waiting: sortedUnits(waiting), all: sortedUnits(rows) },
    initial: { tab: 'wait', waitingSort: { key: 'since', direction: 1 }, allSort: { key: 'req', direction: 1 }, pageSize: 10 },
  }
}
