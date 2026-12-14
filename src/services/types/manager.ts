import type { StateKey } from '../../components/StateBadge/StateBadge'
import type { FinanceTarget } from './finance'

export interface Money {
  amount: number
  currency: string
}

export type EmployeeType = 'Internal' | 'External'

export type ApprovalRole = 'Manager' | 'Training' | 'Finance'

export type StepStatus = 'done' | 'now' | 'locked' | 'skip' | 'no'

export interface TeamRow {
  id: string
  name: string
  jobTitle: string
  businessUnit: string | null
  employeeType: EmployeeType
  overdueCount: number
  overdueHours: number
  missingDurations: number
  oldestOverdue: string | null
  nextDue: string | null
  state: StateKey
}

export type HoursGroup =
  | { people: number; kind: 'under'; hours: number }
  | { people: number; kind: 'each'; hours: number }
  | { people: number; kind: 'range'; from: number; to: number }

export interface TeamSummary {
  fastestThresholdHours: number
  totalOverdueHours: number
  obligationsWithoutDuration: number
  hoursGroups: HoursGroup[]
  weekAnswer: {
    shortestCourseTitle: string
    shortestCourseHours: number
    peopleNeedingOnlyIt: number
    noDurationPersonId: string
  }
}

export interface TeamStateCount {
  state: StateKey
  count: number
}

export interface TeamData {
  manager: string
  referenceDate: string
  summary: TeamSummary
  rows: TeamRow[]
}

export interface Team extends TeamData {
  stateCounts: TeamStateCount[]
  fastest: TeamRow[]
}

export interface CourseOption {
  id: string
  title: string
  provider: string
  durationHours: number | null
}

export interface ManagerActions {
  referenceDate: string
  recommendable: CourseOption[]
  assignable: CourseOption[]
}

export interface QuoteDocument {
  kind: 'quote'
  fileName: string
  title: string
  requestedBy: string
  reference: string
  provider: string
  amount: Money
  date: string
}

export interface CertificateDocument {
  kind: 'certificate'
  fileName: string
  title: string
  awardedTo: string
  issuer: string
  obtained: string
  expires: string
  reference: string
  evidenceRef: string
  validatedBy: ApprovalRole
}

export type EvidenceDocument = QuoteDocument | CertificateDocument

export interface RecoveryStep {
  rank: number | null
  courseId: string
  title: string
  provider: string
  dueDate: string
  durationHours: number | null
}

export type ObligationKind = 'PIFOR' | 'Mandatory' | 'PIFOR + Mandatory' | 'Certification'

export interface Obligation {
  id: string
  courseId: string
  title: string
  kind: ObligationKind
  provider: string
  durationHours: number | null
  dueDate: string
  completedOn: string | null
  daysUntilDue: number | null
  deadlineOrigin: string
  state: StateKey
  explanation: string
  source: string
}

export interface PersonCertification {
  id: string
  title: string
  issuer: string
  obtained: string
  expires: string
  roleRelevant: boolean
  state: StateKey
  stateLabel: string
  hasEvidenceFile?: boolean
  document: CertificateDocument
}

export interface RequestStep {
  role: ApprovalRole
  status: StepStatus
  date: string | null
}

export interface PersonRequest {
  id: string
  courseTitle: string
  type: 'Course' | 'Certification'
  cost: Money
  sent: string
  state: StateKey
  status: string
  steps: RequestStep[]
}

export interface PlatformAccess {
  platform: string
  state: StateKey
  renewsOn: string | null
}

export interface PersonDetailRecord {
  personId: string
  profile: { team: string | null; entryDate: string | null; manager: string }
  headline: {
    overdue: number
    dueSoon: { count: number; inDays: number }
    shortestThree: number
    shortestThreeHours: number
  }
  recoveryPlan: RecoveryStep[]
  obligations: Obligation[]
  certifications: PersonCertification[]
  recommendations: PersonRecommendation[]
  request: PersonRequest | null
  platformAccess: PlatformAccess[]
  platformNote?: string | null
}

export type ApiObligationKind = 'PIFOR' | 'MANDATORY' | 'PIFOR_AND_MANDATORY' | 'CERTIFICATION'

export interface ApiObligation {
  id: string
  courseId: string
  title: string
  kind: ApiObligationKind
  provider: string
  durationHours: number | null
  dueDate: string
  completedOn: string | null
  daysUntilDue: number | null
  deadlineOrigin: string
  windowDays: number
  state: StateKey
}

export interface CompliancePersonResponse {
  personId: string
  profile: PersonDetailRecord['profile']
  headline: Omit<PersonDetailRecord['headline'], 'dueSoon'> & { dueSoon: { count: number; inDays: number | null } }
  recoveryPlan: RecoveryStep[]
  obligations: ApiObligation[]
}

export interface ApiTeamResponse extends Omit<TeamData, 'summary'> {
  summary: Pick<TeamSummary, 'totalOverdueHours' | 'obligationsWithoutDuration'> & Partial<TeamSummary>
}

export interface PersonRecommendation {
  id: string
  courseId: string | null
  title: string
  provider: string | null
  accepted: boolean
  recommendedOn: string | null
}

export type PersonDetailFixture = Omit<PersonDetailRecord, 'recommendations'> & { recommendations: string[] }

export type PersonDetailRecords = Record<string, PersonDetailFixture>

export interface DirectReportDetail {
  kind: 'direct-report'
  person: TeamRow
  manager: string
  referenceDate: string
  detail: PersonDetailRecord | null
}

export interface OutsideTeamNotice {
  kind: 'outside-team'
  personId: string
  manager: string
  directReports: number
}

export type PersonDetailView = DirectReportDetail | OutsideTeamNotice

export type ApprovalBucket = 'wait' | 'done'

export type RequestType = 'Course' | 'Certification'

export interface LastDecision {
  by: ApprovalRole
  outcome: 'approved' | 'rejected'
  date: string
}

export interface CertificationRef {
  id: string
  name: string
}

export interface ApprovalRow {
  id: string
  type: RequestType
  person: string
  subject: string
  certification?: CertificationRef | null
  provider: string
  durationHours: number | null
  renews: string | null
  cost: Money
  sent: string
  state: StateKey
  status: string
  bucket: ApprovalBucket
  waitingDays: number | null
  lastDecision: LastDecision | null
  document: EvidenceDocument | null
}

export interface ApprovalsData {
  manager: string
  referenceDate: string
  rows: ApprovalRow[]
}

export interface Approvals extends ApprovalsData {
  waiting: number
  decided: number
  oldestWaitingSince: string | null
}

export interface EvidenceNote {
  how: string
  sources: string[]
}

export interface FreeAlternative {
  id: string
  title: string
  provider: string
}

export interface ApprovalDetailRecord {
  requestId: string
  personId: string
  courseId: string
  catalogueCost: Money | null
  costCentre: string | null
  waitingSince: string
  decisionDate: string
  approver: string
  justification: { text: string; writtenOn: string }
  brief: {
    assignment: { kind: ObligationKind; dueDate: string }
    activityRecords: number
    freeAlternatives: FreeAlternative[]
  } | null
  rejectReasons: string[]
  evidence: { price: EvidenceNote; assignment: EvidenceNote; activity: EvidenceNote } | null
}

export interface ApprovalDetailView {
  request: ApprovalRow
  requester: TeamRow | null
  detail: ApprovalDetailRecord | null
  reachesFinance: boolean
  target: FinanceTarget | null
  steps: RequestStep[] | null
  decisions: LastDecision[]
}

