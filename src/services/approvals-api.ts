import { dayOf, fetchAllPages, todayIso } from './api-pages'
import { ROLES } from './finance-api'
import { daysBetween, stateKeyOf } from './training-approvals'
import { certificationRefOf, subjectOf } from './request-subject'
import { statusOf } from './training-request-api'
import type { ApiLearningRequest, ApiRequestDecision } from './types/learning-api'
import type { ApprovalDetailRecord, ApprovalDetailView, ApprovalRow, ApprovalsData, LastDecision, TeamRow } from './types/manager'

const WAITING_FOR_MANAGER = 'Waiting for Manager'

function waitsForManager(request: ApiLearningRequest): boolean {
  return request.state === 'PENDING' && request.stage === 'MANAGER'
}

function lastDecisionOf(decision: ApiRequestDecision | undefined): LastDecision | null {
  if (!decision) return null
  return { by: ROLES[decision.role], outcome: decision.outcome === 'APPROVE' ? 'approved' : 'rejected', date: dayOf(decision.date) ?? '' }
}

function waitingDaysOf(request: ApiLearningRequest, referenceDate: string): number | null {
  const since = dayOf(request.waitingSince)
  return waitsForManager(request) && since ? daysBetween(since, referenceDate) : null
}

export function approvalRowFromApi(request: ApiLearningRequest, referenceDate: string): ApprovalRow {
  const status = statusOf(request)
  return {
    id: request.id,
    type: request.certificationId ? 'Certification' : 'Course',
    person: request.person,
    subject: subjectOf(request),
    certification: certificationRefOf(request),
    provider: request.provider,
    durationHours: request.durationHours,
    renews: null,
    cost: { amount: request.costEur, currency: request.currency },
    sent: request.sent,
    state: stateKeyOf(status),
    status: status === WAITING_FOR_MANAGER ? 'Waiting for you' : status,
    bucket: waitsForManager(request) ? 'wait' : 'done',
    waitingDays: waitingDaysOf(request, referenceDate),
    lastDecision: lastDecisionOf(request.decisions.filter((decision) => decision.role === 'MANAGER').at(-1)),
    document: null,
  }
}

export async function fetchApprovalsData(): Promise<ApprovalsData> {
  const [pending, decided] = await Promise.all([
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=pending'),
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=decided'),
  ])
  const referenceDate = todayIso()
  const requests = [...pending, ...decided]
  return { manager: requests[0]?.manager ?? '', referenceDate, rows: requests.map((request) => approvalRowFromApi(request, referenceDate)) }
}

function recordFromApi(request: ApiLearningRequest, referenceDate: string): ApprovalDetailRecord {
  return {
    requestId: request.id,
    personId: request.personId,
    courseId: request.courseId ?? '',
    catalogueCost: null,
    costCentre: null,
    waitingSince: dayOf(request.waitingSince) ?? request.sent,
    decisionDate: referenceDate,
    approver: request.manager ?? '',
    justification: { text: request.justification, writtenOn: request.sent },
    brief: null,
    rejectReasons: [],
    evidence: null,
  }
}

export function approvalDetailFromApi(request: ApiLearningRequest, requester: TeamRow | null, referenceDate: string): ApprovalDetailView {
  return {
    request: approvalRowFromApi(request, referenceDate),
    requester,
    detail: recordFromApi(request, referenceDate),
    reachesFinance: request.paid,
    target: waitsForManager(request) ? { stage: 'MANAGER', version: request.version } : null,
    steps: request.steps.map((step) => ({ role: ROLES[step.role], status: step.status, date: dayOf(step.date) })),
    decisions: request.decisions.flatMap((decision) => lastDecisionOf(decision) ?? []),
  }
}
