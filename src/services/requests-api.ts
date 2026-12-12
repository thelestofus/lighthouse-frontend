import type { StateKey } from '../components/StateBadge/StateBadge'
import { apiJson } from './api'
import { certificationRefOf, subjectOf } from './request-subject'
import type { EmployeeRequest, HistoryEvent, NewRequestCourse, NewRequestOptions, RequestDetail, RequestStep, StepRole, StepStatus } from './types/employee-records'

type ApiRole = 'MANAGER' | 'TRAINING' | 'FINANCE'
type ApiState = 'PENDING' | 'APPROVED' | 'REJECTED' | 'IMPLEMENTED'

interface ApiStep {
  role: ApiRole
  status: StepStatus
  actor: string | null
  date: string | null
}

interface ApiDecision {
  sequence: number
  role: ApiRole
  outcome: 'APPROVE' | 'REJECT'
  decider: string | null
  comment: string | null
  date: string
}

export interface ApiRequest {
  id: string
  person: string
  courseId: string | null
  course: string | null
  certificationId?: string | null
  certificationName?: string | null
  costEur: number
  paid: boolean
  sent: string
  justification: string
  state: ApiState
  stage: ApiRole | null
  waitingSince: string | null
  manager: string
  steps: ApiStep[]
  decisions: ApiDecision[]
}

interface ApiPage<T> {
  items: T[]
  totalPages: number
}

interface ApiCourse {
  id: string
  title: string
  costEur: number
}

const ROLES: Readonly<Record<ApiRole, StepRole>> = { MANAGER: 'Manager', TRAINING: 'Training', FINANCE: 'Finance' }
const STATES: Readonly<Record<ApiState, StateKey>> = { PENDING: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected', IMPLEMENTED: 'Approved' }
const REJECTED_LABELS: Readonly<Record<StepRole, string>> = { Manager: 'Rejected by the Manager', Training: 'Rejected by Training', Finance: 'Rejected by Finance' }
const APPROVED_EVENTS: Readonly<Record<StepRole, string>> = { Manager: 'Approved by the Manager', Training: 'Approved by Training', Finance: 'Approved by Finance' }
const WAITING_EVENTS: Readonly<Record<StepRole, string>> = {
  Manager: 'Waiting for Manager to decide',
  Training: 'Waiting for Training to decide',
  Finance: 'Waiting for Finance to decide',
}
const PAGE_SIZE = 100

function day(instant: string | null): string | null {
  return instant === null ? null : instant.slice(0, 10)
}

function mapStep(step: ApiStep): RequestStep {
  return { role: ROLES[step.role], status: step.status, actor: step.actor, date: day(step.date) }
}

function statusLabel(request: ApiRequest): string {
  if (request.state === 'PENDING' && request.stage) return `Waiting for ${ROLES[request.stage]}`
  if (request.state === 'IMPLEMENTED') return 'Implemented'
  if (request.state !== 'REJECTED') return 'Approved'
  const rejected = request.steps.find((step) => step.status === 'rejected')
  return REJECTED_LABELS[rejected ? ROLES[rejected.role] : 'Manager']
}

function afterApprover(request: ApiRequest): string | null {
  const previous = request.steps.filter((step) => step.status === 'done').at(-1)
  return request.stage && request.stage !== 'MANAGER' ? (previous?.actor ?? null) : null
}

export function mapRequest(request: ApiRequest): EmployeeRequest {
  const managerStep = request.steps.find((step) => step.role === 'MANAGER')
  return {
    id: request.id,
    courseId: request.courseId ?? '',
    course: subjectOf(request),
    certification: certificationRefOf(request),
    costEur: request.costEur,
    sentOn: request.sent,
    currentStep: request.stage ? ROLES[request.stage] : null,
    afterApprover: afterApprover(request),
    state: STATES[request.state],
    statusLabel: statusLabel(request),
    manager: request.manager,
    managerDecidedOn: managerStep?.status === 'done' ? day(managerStep.date) : null,
    steps: request.steps.map(mapStep),
  }
}

function decisionEvent(decision: ApiDecision): HistoryEvent {
  const approved = decision.outcome === 'APPROVE'
  const role = ROLES[decision.role]
  return { date: day(decision.date), actor: decision.decider ?? role, what: approved ? APPROVED_EVENTS[role] : REJECTED_LABELS[role], state: approved ? 'Approved' : 'Rejected' }
}

function waitingEvent(request: ApiRequest): HistoryEvent[] {
  if (request.state !== 'PENDING' || !request.stage) return []
  return [{ date: day(request.waitingSince), actor: ROLES[request.stage], what: WAITING_EVENTS[ROLES[request.stage]], state: 'Pending' }]
}

function financeSkippedEvent(request: ApiRequest): HistoryEvent[] {
  if (request.paid) return []
  return [{ date: request.sent, actor: 'Lighthouse', what: 'Finance step skipped, the request is free', state: 'Not Applicable' }]
}

function historyOf(request: ApiRequest): HistoryEvent[] {
  const sent: HistoryEvent = { date: request.sent, actor: request.person, what: 'Request sent to {0}', whatValue: request.manager, state: 'Pending' }
  const decisions = request.decisions.map(decisionEvent)
  return [...waitingEvent(request), ...decisions.reverse(), ...financeSkippedEvent(request), sent]
}

function trainingOwnerOf(request: ApiRequest): string | null {
  return request.steps.find((step) => step.role === 'TRAINING')?.actor ?? null
}

export function mapRequestDetail(request: ApiRequest): RequestDetail {
  return {
    request: mapRequest(request),
    employee: request.person,
    trainingOwner: trainingOwnerOf(request),
    referenceDate: request.sent,
    catalogueCostEur: request.costEur,
    justification: request.justification,
    attachments: [],
    attachmentPreset: null,
    history: historyOf(request),
    cancellation: null,
  }
}

async function activeCourses(): Promise<ApiCourse[]> {
  const path = (page: number) => `/api/learning/catalog?active=true&page=${page}&size=${PAGE_SIZE}`
  const first = await apiJson<ApiPage<ApiCourse>>(path(0))
  const rest = await Promise.all(Array.from({ length: first.totalPages - 1 }, (_, index) => apiJson<ApiPage<ApiCourse>>(path(index + 1))))
  return [first, ...rest].flatMap((page) => page.items)
}

export async function fetchNewRequestOptions(): Promise<NewRequestOptions> {
  const courses: NewRequestCourse[] = (await activeCourses()).map(({ id, title, costEur }) => ({ id, title, costEur }))
  return { courses, askCostDetails: false }
}

export async function fetchRequests(): Promise<ApiRequest[]> {
  const page = await apiJson<ApiPage<ApiRequest>>(`/api/learning/requests/mine?page=0&size=${PAGE_SIZE}`)
  return page.items
}

export function fetchRequest(requestId: string): Promise<ApiRequest> {
  return apiJson<ApiRequest>(`/api/learning/requests/${encodeURIComponent(requestId)}`)
}
