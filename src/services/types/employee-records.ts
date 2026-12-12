import type { StateKey } from '../../components/StateBadge/StateBadge'
import type { CertificationRef } from './manager'

export type ProviderKey = string

const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  IFCAM: 'IFCAM',
  LinkedIn: 'LinkedIn Learning',
  Pluralsight: 'Pluralsight',
}

export function providerLabel(provider: ProviderKey): string {
  return PROVIDER_LABELS[provider] ?? provider
}

export type FactValue = string | number | { date: string } | { percent: number }

export interface FactLine {
  label: string
  value: FactValue
}

export interface CatalogueCourse {
  id: string
  title: string
  provider: ProviderKey
  category: string
  durationHours: number | null
  costEur: number
  cover?: string
  obligation?: EmployeeCourseObligation
}

export interface EmployeeCourseObligation {
  due: string | null
  state: StateKey | null
  trainingStatus: StateKey | null
  completedOn: string | null
}

export interface CourseSuggestion {
  courseId: string
  why: string
}

export interface CatalogueData {
  pageSize: number
  exampleQuery: string
  suggestions: CourseSuggestion[]
  courses: CatalogueCourse[]
}

export interface Catalogue extends CatalogueData {
  providers: ProviderKey[]
  categories: string[]
}

export interface Evidence {
  value: FactValue
  how: string
  sources: string[]
  lines: FactLine[]
}

export interface CourseFacts extends CatalogueCourse {
  providerContentId: string | null
  externalUrl: string | null
  status: StateKey
}

export interface CourseDescription {
  text: string
  skills: string[]
}

export interface CourseObligation {
  assignmentId: string
  type: string
  deadlineFrom: string
  assignedOn: string
  dueDate: string
  daysLeft: number
  warningDays: number
  atRiskFrom: string
  overdueFrom: string
  status: StateKey
}

export type TimelineKind = 'Today' | 'Due date' | 'Overdue if not completed'

export interface CourseTimelineEntry {
  date: string
  kind: TimelineKind
  state: StateKey
}

export interface CourseProgress {
  percent: number
  state: StateKey
  fileFrom: string
  fileTo: string
}

export interface CourseAccess {
  state: StateKey
  activePlatform: string
  renewalOn: string
}

export interface CoursePersonalRecord {
  referenceDate: string
  manager: string
  overallStatus: StateKey
  overdueTrainings: number
  description: CourseDescription
  obligation: CourseObligation
  timeline: CourseTimelineEntry[]
  progress: CourseProgress
  access: CourseAccess
  dueEvidence: Evidence
  progressEvidence: Evidence
}

export interface CourseDetailFixture {
  record: CoursePersonalRecord
  providerContentId: string
  externalUrl: string
  similarCourseIds: string[]
}

export interface CourseDetail {
  course: CourseFacts
  catalogueDescription: string | null
  record: CoursePersonalRecord | null
  similar: CatalogueCourse[]
  requestable: boolean
  enrolment: 'available' | 'enrolled' | null
}

export type StepRole = 'Manager' | 'Training' | 'Finance'
export type StepStatus = 'done' | 'now' | 'locked' | 'rejected' | 'skip'

export interface RequestStep {
  role: StepRole
  status: StepStatus
  actor: string | null
  date: string | null
}

export interface EmployeeRequest {
  id: string
  courseId: string
  course: string
  certification?: CertificationRef | null
  costEur: number
  sentOn: string
  currentStep: StepRole | null
  afterApprover: string | null
  state: StateKey
  statusLabel: string
  manager: string
  managerDecidedOn: string | null
  costCentre?: string | null
  steps: RequestStep[]
}

export interface NewRequestCourse {
  id: string
  title: string
  costEur: number
}

export interface NewRequestOptions {
  courses: NewRequestCourse[]
  askCostDetails: boolean
}

export interface NewRequestInput {
  courseId: string
  justification: string
}

export interface RequestsData {
  requests: EmployeeRequest[]
  newRequest: NewRequestOptions
}

export interface HistoryEvent {
  date: string | null
  actor: string
  what: string
  whatValue?: string
  state: StateKey
}

export interface AttachmentPreset {
  fileName: string
  kind: string
  addedOn: string
}

export interface RequestCancellation {
  history: HistoryEvent[]
  label: string
  state: StateKey
}

export interface RequestDetail {
  request: EmployeeRequest
  employee: string
  trainingOwner: string | null
  referenceDate: string
  catalogueCostEur: number
  justification: string
  attachments: AttachmentPreset[]
  attachmentPreset: AttachmentPreset | null
  history: HistoryEvent[]
  cancellation: RequestCancellation | null
}

export interface CertificationRequestLink {
  id: string
  state: StateKey
  stateLabel: string
  stage: string | null
}

export interface Certificate {
  id: string
  name: string
  issuer: string
  obtainedOn: string
  expiresOn: string
  daysSinceExpiry: number | null
  state: StateKey
  validationLabel: string
  evidenceRef: string
  roleRelevant: boolean
  costEur: number
  hasEvidenceFile?: boolean
  validatedOn?: string | null
  request?: CertificationRequestLink | null
  renews?: string | null
  renewedBy?: string | null
}

export interface RenewalPreset {
  fileName: string
  name: string
  issuer: string
  obtainedOn: string
  expiresOn: string
  renews: string
}

export interface CertificationsData {
  referenceDate: string
  owner: string
  certificates: Certificate[]
  renewalPreset: RenewalPreset
}

export interface CertificationDetail {
  referenceDate: string
  owner: string
  certificate: Certificate
  evidenceNote: string
  warningWindowDays: number
  warningWindowStartsOn: string
  renews: string | null
  renewedBy: string | null
  renewalFileName: string
  history: HistoryEvent[]
}
