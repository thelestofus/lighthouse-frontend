import type { StepStatus } from './manager'

export type ApiRequestState = 'PENDING' | 'APPROVED' | 'REJECTED' | 'IMPLEMENTED'

export type ApiStage = 'MANAGER' | 'TRAINING' | 'FINANCE'

export interface ApiRequestStep {
  role: ApiStage
  status: StepStatus
  actor: string | null
  date: string | null
}

export interface ApiRequestDecision {
  sequence: number
  role: ApiStage
  outcome: 'APPROVE' | 'REJECT'
  decider: string | null
  comment: string | null
  date: string
}

export interface ApiLearningRequest {
  id: string
  personId: string
  person: string
  businessUnit: string
  courseId: string | null
  course: string | null
  certificationId?: string | null
  certificationName?: string | null
  provider: string
  durationHours: number | null
  costEur: number
  currency: string
  paid: boolean
  sent: string
  justification: string
  state: ApiRequestState
  stage: ApiStage | null
  version: number
  waitingSince: string | null
  closedOn: string | null
  manager: string | null
  steps: ApiRequestStep[]
  decisions: ApiRequestDecision[]
}

export interface ApiPage<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export type ApiCertificationState = 'PENDING_VALIDATION' | 'VALIDATED' | 'REJECTED' | 'EXPIRED'

export interface ApiCertification {
  id: string
  personId: string
  person: string
  name: string
  issuer: string
  obtainedDate: string
  expirationDate: string
  roleRelevant: boolean
  paid: boolean
  costEur: number
  state: ApiCertificationState
  evidenceReference: string | null
  hasEvidenceFile: boolean
  evidenceFileName: string | null
  evidenceContentType: string | null
  renewsCertificationId: string | null
  renewedBy?: string | null
  requestId?: string | null
  requestState?: ApiRequestState | null
  requestStage?: ApiStage | null
  validatedOn?: string | null
  decidedAt: string | null
  decisionComment: string | null
  createdAt: string
  version: number
}

export interface ApiNotification {
  id: string
  type: string
  params: Record<string, string>
  sourceEventId: string
  createdAt: string
  readAt: string | null
}

export interface ApiCourse {
  id: string
  title: string
  description: string | null
  provider: string | null
  providerContentId: string | null
  category: string | null
  durationHours: number | null
  costEur: number
  active: boolean
  url: string | null
  version: number
  cover?: string | null
}

export interface ApiCourseCommand {
  courseId: string | null
  title: string
  description: string | null
  provider: string | null
  providerContentId: string | null
  category: string | null
  durationHours: number | null
  costEur: number
  active: boolean
  externalUrl: string | null
  expectedVersion: number | null
}

export type ApiPathStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETE' | 'NOT_APPLICABLE'

export interface ApiCompletionEvidence {
  activityId: string
  completedOn: string
  evidenceCount: number
}

export interface ApiPathModule {
  number: number
  moduleId: string
  courseId: string
  title: string
  provider: string
  mandatory: boolean
  completed: boolean
  completedOn: string | null
  completionEvidence: ApiCompletionEvidence | null
}

export interface ApiPath {
  id: string
  personId: string
  pathId: string
  title: string
  assignedOn: string
  dueOn: string
  mandatoryModules: number
  completedModules: number
  percent: number | null
  status: ApiPathStatus
  validationError: string | null
  modules: ApiPathModule[]
}

export type ApiPlatformAccessState = 'ACTIVE' | 'INACTIVE' | 'UNKNOWN'

export interface ApiPlatformAccess {
  platform: string
  state: ApiPlatformAccessState
  renewalDate: string | null
}

export interface ApiPersonAccess {
  personId: string
  platforms: ApiPlatformAccess[]
}

export type ApiAssignmentType = 'MANDATORY' | 'RECOMMENDED' | 'VOLUNTARY'

export type ApiAssignmentState = 'ASSIGNED' | 'ACCEPTED' | 'DECLINED'

export interface ApiAssignment {
  id: string
  personId: string
  person: string
  courseId: string
  course: string
  provider: string
  durationHours: number | null
  type: ApiAssignmentType
  assignedByPersonId: string
  assignedBy: string
  assignedDate: string
  targetDate: string | null
  state: ApiAssignmentState
  version: number
}

export interface ApiBulkAssignmentResult {
  created: ApiAssignment[]
  skippedPersonIds: string[]
}

export interface NewAssignmentInput {
  personIds: string[]
  courseId: string
  type: ApiAssignmentType
  targetDate: string | null
}

export type TransitionFrequency = 'IMMEDIATE' | 'DAILY'

export interface NotificationSettingsWire {
  transitionFrequency: TransitionFrequency
  changedBy: string | null
  changedAt: string | null
  defaultTransitionFrequency: TransitionFrequency
}
