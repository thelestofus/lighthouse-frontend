import { apiJson } from './api'
import { certificationRefOf, subjectOf } from './request-subject'
import type { ApprovalRole } from './types/manager'
import type { FinanceApprovalsData, FinanceDecision, FinanceRequestRecord, FinanceRow, FinanceTarget } from './types/finance'
import type { ApiLearningRequest, ApiPage, ApiStage } from './types/learning-api'

const PAGE_SIZE = 100
export const ROLES: Record<ApiStage, ApprovalRole> = { MANAGER: 'Manager', TRAINING: 'Training', FINANCE: 'Finance' }

function day(instant: string | null): string | null {
  return instant === null ? null : instant.slice(0, 10)
}

function decisionOf(request: ApiLearningRequest): FinanceDecision {
  if (request.state === 'PENDING') return 'Pending'
  return request.state === 'REJECTED' ? 'Rejected' : 'Approved'
}

function dateOfRole(request: ApiLearningRequest, role: ApiStage): string | null {
  return day(request.decisions.filter((item) => item.role === role).at(-1)?.date ?? null)
}

export function financeRowFromApi(request: ApiLearningRequest): FinanceRow {
  const pending = request.state === 'PENDING'
  return {
    id: request.id,
    person: request.person,
    businessUnit: request.businessUnit,
    course: subjectOf(request),
    certification: certificationRefOf(request),
    cost: { amount: request.costEur, currency: request.currency },
    reachedFinance: pending ? day(request.waitingSince) : dateOfRole(request, 'TRAINING'),
    decided: pending ? null : (dateOfRole(request, 'FINANCE') ?? day(request.closedOn)),
    decision: decisionOf(request),
  }
}

export function financeTargetFromApi(request: ApiLearningRequest): FinanceTarget | null {
  if (request.state !== 'PENDING' || request.stage !== 'FINANCE') return null
  return { stage: request.stage, version: request.version }
}

export function financeRecordFromApi(request: ApiLearningRequest): FinanceRequestRecord {
  return {
    requestId: request.id,
    courseId: request.courseId ?? '',
    durationHours: request.durationHours,
    catalogueCost: null,
    costCentre: null,
    sent: request.sent,
    justification: request.justification,
    steps: request.steps.map((step) => ({ role: ROLES[step.role], date: day(step.date), approvalRef: null, status: step.status })),
    priceEvidence: null,
  }
}

async function requestPage(state: 'pending' | 'decided', page: number): Promise<ApiPage<ApiLearningRequest>> {
  return apiJson<ApiPage<ApiLearningRequest>>(`/api/learning/approvals?state=${state}&page=${page}&size=${PAGE_SIZE}`)
}

async function allRequests(state: 'pending' | 'decided'): Promise<{ items: ApiLearningRequest[]; total: number }> {
  const first = await requestPage(state, 0)
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) => requestPage(state, index + 1)))
  return { items: [first, ...rest].flatMap((page) => page.items), total: first.totalItems }
}

export async function financeApprovalsFromApi(): Promise<FinanceApprovalsData> {
  const [pending, decided] = await Promise.all([allRequests('pending'), allRequests('decided')])
  return {
    referenceDate: new Date().toISOString().slice(0, 10),
    inbox: { waitingForFinance: pending.total, paidWithTraining: null, paidWithManagers: null },
    rows: decided.items.map(financeRowFromApi),
    pending: pending.items.map(financeRowFromApi),
  }
}

export function financeRequestFromApi(requestId: string): Promise<ApiLearningRequest> {
  return apiJson<ApiLearningRequest>(`/api/learning/requests/${encodeURIComponent(requestId)}`)
}
