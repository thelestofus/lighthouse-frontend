import { apiJson, ApiError } from './api'
import { dayOf, fetchAllPages, todayIso } from './api-pages'
import { certificationRefOf, subjectOf } from './request-subject'
import type { ApiLearningRequest, ApiStage } from './types/learning-api'
import type { RequestStatus, TrainingApprovalsData, TrainingRequestRecord } from './types/training-admin'

const WAITING: Record<ApiStage, RequestStatus> = {
  MANAGER: 'Waiting for Manager',
  TRAINING: 'Waiting for Training',
  FINANCE: 'Waiting for Finance',
}

const REJECTED: Record<ApiStage, RequestStatus> = {
  MANAGER: 'Rejected by Manager',
  TRAINING: 'Rejected by Training',
  FINANCE: 'Rejected by Finance',
}

export function statusOf(request: ApiLearningRequest): RequestStatus {
  if (request.state === 'PENDING') return WAITING[request.stage ?? 'MANAGER']
  if (request.state !== 'REJECTED') return 'Approved'
  const rejection = request.decisions.filter((decision) => decision.outcome === 'REJECT').at(-1)
  return REJECTED[rejection?.role ?? 'TRAINING']
}

export function trainingRecordFromApi(request: ApiLearningRequest): TrainingRequestRecord {
  return {
    id: request.id,
    person: request.person,
    businessUnit: request.businessUnit,
    course: subjectOf(request),
    courseId: request.courseId ?? '',
    certification: certificationRefOf(request),
    costEur: request.costEur,
    sent: request.sent,
    waitingSince: dayOf(request.waitingSince),
    closedOn: dayOf(request.closedOn),
    status: statusOf(request),
  }
}

export async function fetchTrainingApprovalsData(): Promise<TrainingApprovalsData> {
  const [pending, decided] = await Promise.all([
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=pending'),
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=decided'),
  ])
  return { referenceDate: todayIso(), requests: [...pending, ...decided].map(trainingRecordFromApi) }
}

export async function fetchTrainingRequest(requestId: string): Promise<ApiLearningRequest | null> {
  try {
    return await apiJson<ApiLearningRequest>(`/api/learning/requests/${encodeURIComponent(requestId)}`)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}
