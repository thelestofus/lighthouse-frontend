import { getCatalogueAdminData } from './catalogue-admin'
import { dayOf, todayIso } from './api-pages'
import { dataSource, loadData } from './client'
import { getTrainingApprovalsData, toApprovalRow } from './training-approvals'
import { fetchTrainingRequest, trainingRecordFromApi } from './training-request-api'
import type { ApiLearningRequest, ApiStage } from './types/learning-api'
import type { RequestStep } from './types/manager'
import type {
  ApprovalDecision,
  TrainingApprovalRow,
  TrainingRequestDetail,
  TrainingRequestDetailData,
} from './types/training-admin'

type Role = RequestStep['role']

const ROLE_FLOW: Role[] = ['Manager', 'Training', 'Finance']
const ROLE_OF_STAGE: Record<ApiStage, Role> = { MANAGER: 'Manager', TRAINING: 'Training', FINANCE: 'Finance' }

function getDetailData(): Promise<TrainingRequestDetailData> {
  return loadData<TrainingRequestDetailData>('training/training-request-detail')
}

function roleOfStatus(status: string): Role | null {
  return ROLE_FLOW.find((role) => status.endsWith(role)) ?? null
}

function knownDecisions(request: TrainingApprovalRow): ApprovalDecision[] {
  const waitingRole = request.status.startsWith('Waiting') ? roleOfStatus(request.status) : null
  if (waitingRole === 'Training' && request.waitingSince) return [{ role: 'Manager', outcome: 'Approved', date: request.waitingSince }]
  if (!request.closedOn) return []
  if (request.status === 'Approved') return [{ role: request.costEur > 0 ? 'Finance' : 'Training', outcome: 'Approved', date: request.closedOn }]
  const rejecter = roleOfStatus(request.status)
  return rejecter ? [{ role: rejecter, outcome: 'Rejected', date: request.closedOn }] : []
}

function stepsOf(request: TrainingApprovalRow, decisions: ApprovalDecision[]): RequestStep[] {
  const roles = request.costEur > 0 ? ROLE_FLOW : ROLE_FLOW.slice(0, 2)
  const current = request.status.startsWith('Waiting') ? roleOfStatus(request.status) : null
  const rejecter = request.status.startsWith('Rejected') ? roleOfStatus(request.status) : null
  const approved = request.status === 'Approved'
  return roles.map((role, index) => {
    const decision = decisions.find((item) => item.role === role)
    const date = decision?.date ?? (role === current ? request.waitingSince : null)
    if (role === rejecter) return { role, status: 'no', date }
    if (rejecter && index > roles.indexOf(rejecter)) return { role, status: 'skip', date: null }
    if (approved || (current && index < roles.indexOf(current)) || (rejecter && index < roles.indexOf(rejecter))) return { role, status: 'done', date }
    return { role, status: role === current || (!current && index === 0) ? 'now' : 'locked', date }
  })
}

export function trainingDetailFromApi(wire: ApiLearningRequest, referenceDate: string): TrainingRequestDetail {
  const request = toApprovalRow(trainingRecordFromApi(wire), referenceDate)
  const awaitingTraining = wire.state === 'PENDING' && wire.stage === 'TRAINING'
  return {
    referenceDate,
    reviewer: '',
    request,
    personId: wire.personId,
    hasRecord: false,
    justification: wire.justification,
    catalogueCostEur: null,
    durationHours: wire.durationHours,
    catalogueRow: null,
    requestRow: 0,
    requestCount: 0,
    manager: wire.manager,
    costCentre: null,
    decisions: wire.decisions.map((item) => ({ role: ROLE_OF_STAGE[item.role], outcome: item.outcome === 'APPROVE' ? 'Approved' : 'Rejected', date: dayOf(item.date) ?? '' })),
    steps: wire.steps.map((step) => ({ role: ROLE_OF_STAGE[step.role], status: step.status, date: dayOf(step.date) ?? (step.status === 'now' ? dayOf(wire.waitingSince) : null) })),
    otherRequests: [],
    brief: null,
    completion: null,
    target: awaitingTraining ? { stage: 'TRAINING', version: wire.version } : null,
  }
}

async function getTrainingRequestDetailFromApi(requestId: string): Promise<TrainingRequestDetail | null> {
  const wire = await fetchTrainingRequest(requestId)
  return wire ? trainingDetailFromApi(wire, todayIso()) : null
}

export async function getTrainingRequestDetail(requestId: string): Promise<TrainingRequestDetail | null> {
  if (dataSource() === 'api') return getTrainingRequestDetailFromApi(requestId)
  const [approvals, detail, catalogue] = await Promise.all([getTrainingApprovalsData(), getDetailData(), getCatalogueAdminData()])
  const index = approvals.requests.findIndex((item) => item.id === requestId)
  const record = approvals.requests[index]
  if (!record) return null
  const request = toApprovalRow(record, approvals.referenceDate)
  const extras = detail.records[requestId]
  const courseIndex = catalogue.courses.findIndex((course) => course.id === record.courseId)
  const course = catalogue.courses[courseIndex]
  const decisions = extras?.decisions ?? knownDecisions(request)
  return {
    referenceDate: approvals.referenceDate,
    reviewer: detail.reviewer,
    request,
    personId: null,
    hasRecord: extras !== undefined,
    justification: extras?.justification ?? null,
    catalogueCostEur: course?.costEur ?? null,
    durationHours: course?.durationHours ?? null,
    catalogueRow: course ? courseIndex + 2 : null,
    requestRow: index + 2,
    requestCount: approvals.requests.length,
    manager: extras?.manager ?? null,
    costCentre: extras?.costCentre ?? null,
    decisions,
    steps: stepsOf(request, decisions),
    otherRequests: approvals.requests.filter((item) => item.person === record.person && item.id !== requestId).map((item) => item.id),
    brief: extras?.brief ?? null,
    completion: extras?.completion ?? null,
    target: request.decidable ? { stage: 'TRAINING', version: 0 } : null,
  }
}
