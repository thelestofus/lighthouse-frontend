import type { StateKey } from '../../components/StateBadge/StateBadge'
import type { CertificationRequestLink } from './employee-records'
import type { ApprovalRole, CertificationRef, RequestStep } from './manager'

export type RequestStatus =
  | 'Waiting for Manager'
  | 'Waiting for Training'
  | 'Waiting for Finance'
  | 'Approved'
  | 'Rejected by Manager'
  | 'Rejected by Training'
  | 'Rejected by Finance'

export type RequestStateKey = Extract<StateKey, 'Pending' | 'Approved' | 'Rejected'>

export type RequestKind = 'Free' | 'Paid'

export type NextStepKey = 'Then Training and Finance' | 'Then Training' | 'Then Finance' | 'Final step, free' | 'Final step' | 'Closed'

export interface NextStep {
  key: NextStepKey
  closedOn: string | null
}

export interface TrainingRequestRecord {
  id: string
  person: string
  businessUnit: string
  course: string
  courseId: string
  certification?: CertificationRef | null
  costEur: number
  sent: string
  waitingSince: string | null
  closedOn: string | null
  status: RequestStatus
}

export interface TrainingApprovalsData {
  referenceDate: string
  requests: TrainingRequestRecord[]
}

export interface TrainingApprovalRow extends TrainingRequestRecord {
  kind: RequestKind
  stateKey: RequestStateKey
  waitingDays: number | null
  next: NextStep
  decidable: boolean
}

export interface TrainingApprovalsInitialState {
  tab: 'wait' | 'all'
  waitingSort: { key: 'since'; direction: 1 | -1 }
  allSort: { key: 'req'; direction: 1 | -1 }
  pageSize: number
}

export interface TrainingApprovals {
  referenceDate: string
  rows: TrainingApprovalRow[]
  waiting: TrainingApprovalRow[]
  waitingCount: number
  waitingPaidCount: number
  oldestWaitingSince: string | null
  allSameWaitingSince: boolean
  statuses: RequestStatus[]
  businessUnits: { waiting: string[]; all: string[] }
  initial: TrainingApprovalsInitialState
}

export interface ApprovalDecision {
  role: ApprovalRole
  outcome: 'Approved' | 'Rejected'
  date: string
}

export interface RequestAssignment {
  id: string
  type: 'Mandatory' | 'Voluntary'
  assignedOn: string
  targetDate: string
  row: number
}

export interface RequestBrief {
  completedOn: string
  assignment: RequestAssignment
}

export interface RequestCompletionEvidence {
  code: string
  spentHours: number
  session: string
  registeredOn: string
  scanCode: string
  scanCompletedOn: string
  scanRow: number
  sourceFile: string
  sourceRow: number
}

export interface TrainingRequestExtras {
  justification: string
  manager: string | null
  costCentre: string | null
  decisions: ApprovalDecision[]
  brief: RequestBrief
  completion: RequestCompletionEvidence
}

export interface TrainingRequestDetailData {
  referenceDate: string
  reviewer: string
  records: Record<string, TrainingRequestExtras>
}

export interface TrainingRequestDetail {
  referenceDate: string
  reviewer: string
  request: TrainingApprovalRow
  personId: string | null
  hasRecord: boolean
  justification: string | null
  catalogueCostEur: number | null
  durationHours: number | null
  catalogueRow: number | null
  requestRow: number
  requestCount: number
  manager: string | null
  costCentre: string | null
  decisions: ApprovalDecision[]
  steps: RequestStep[]
  otherRequests: string[]
  brief: RequestBrief | null
  completion: RequestCompletionEvidence | null
  target: { stage: string; version: number } | null
}

export interface CatalogueCourseRecord {
  id: string
  title: string
  provider: string
  providerContentId: string
  category: string
  durationHours: number | null
  costEur: number
  active: boolean
}

export interface CatalogueAdminData {
  courses: CatalogueCourseRecord[]
}

export interface CatalogueAdminCourse extends CatalogueCourseRecord {
  line: number | null
}

export interface ProviderDurationCount {
  provider: string
  missing: number
  total: number
}

export interface DuplicateTitleGroup {
  title: string
  courses: CatalogueAdminCourse[]
}

export interface CatalogueAdminInitialState {
  pageSize: number
  pageSizes: number[]
  panel: 'none'
  sort: null
  filters: { provider: string; category: string; duration: string; active: string }
}

export interface CatalogueAdmin {
  courses: CatalogueAdminCourse[]
  providers: string[]
  categories: string[]
  total: number
  activeCount: number
  missingDurationCount: number
  duplicateCourseCount: number
  missingByProvider: ProviderDurationCount[]
  duplicateGroup: DuplicateTitleGroup | null
  nextCourseId: string
  initial: CatalogueAdminInitialState
}

export type DescriptionStatus = 'review' | 'approved' | 'none'

export type DescriptionSource = 'ai' | 'model' | 'human'

export interface CourseDescription {
  text: string
  status: DescriptionStatus
  source: DescriptionSource
}

export interface CourseObligationCounts {
  total: number
  completed: number
  compliant: number
  atRisk: number
  nonCompliant: number
}

export interface CourseObligations extends CourseObligationCounts {
  code: string
  groups: string[]
  unresolvedEmployees: number
  initialDeadlineDays: number
}

export interface CourseObligationsView extends CourseObligationCounts {
  referenceDate: string
  pifor?: CourseObligations
  countedAsCompliant: number
  ratePercent: number | null
}

export interface CourseUsage {
  enrolment: { id: string; person: string; date: string }
  request: { id: string; person: string; costEur: number; sent: string; approvedOn: string }
  learningPaths: number
}

export interface CourseProviderActivity {
  extract: {
    registrations: number
    emails: number
    completions: number
    firstCompletion: string
    lastCompletion: string
    groupingCode: string
  }
  supplementary: { records: number; id: string; person: string; percent: number; hours: number; date: string; requestId: string }
  sessions: { name: string; count: number }[]
}

export interface CourseUsageTotals {
  voluntary: number
  recommended: number
  mandatory: number
  requests: number
  paths: string[]
}

export interface CourseActivityTotal {
  provider: 'IFCAM' | 'LINKEDIN_LEARNING' | 'PLURALSIGHT' | 'SUPPLEMENTARY'
  records: number
  completed: number
}

export interface CourseRecords {
  obligations: (CourseObligationCounts & { referenceDate: string }) | null
  piforCodes: string[]
  importedVoluntary: number
  activity: CourseActivityTotal[]
}

export interface CourseAdminExtras {
  url: string
  description: CourseDescription
  obligations: CourseObligations
  usage: CourseUsage
  activity: CourseProviderActivity
}

export interface CourseAdminDetailData {
  referenceDate: string
  reviewer: string
  records: Record<string, CourseAdminExtras>
}

export type CourseHistoryKind = 'descriptionGenerated' | 'piforLinked' | 'catalogueAdded'

export interface CourseHistoryEntry {
  kind: CourseHistoryKind
  state: StateKey
  row: number | null
  code: string | null
}

export interface WarningWindow {
  days: 15 | 30
  kind: 'short' | 'long'
}

export interface CourseAdminDetail {
  referenceDate: string
  reviewer: string
  course: CatalogueAdminCourse
  url: string | null
  warningWindow: WarningWindow
  description: CourseDescription | null
  obligations: CourseObligationsView | null
  usage: CourseUsage | (CourseUsageTotals & Pick<CourseRecords, 'piforCodes' | 'importedVoluntary'>) | null
  activity: CourseProviderActivity | CourseActivityTotal[] | null
  history: CourseHistoryEntry[]
  version: number | null
}

export type DescriptionOrigin = '' | 'generated'

export interface CourseFormValues {
  title: string
  provider: string
  providerContentId: string
  category: string
  durationHours: string
  durationMinutes: string
  cost: string
  url: string
  active: boolean
  description: string
  descriptionOrigin: DescriptionOrigin
}

export interface CourseFormExtras {
  url: string
  description: string
  descriptionOrigin: DescriptionOrigin
}

export interface CourseFormPifor {
  code: string
  groupCount: number
  obligations: number
}

export interface CourseFormData {
  referenceDate: string
  reviewer: string
  newCourse: CourseFormValues
  edit: Record<string, CourseFormExtras>
  pifor: CourseFormPifor
}

export interface DuplicateCandidate {
  id: string
  title: string
  provider: string
}

export interface CourseForm {
  mode: 'add' | 'edit'
  courseId: string | null
  referenceDate: string
  reviewer: string
  initial: CourseFormValues
  providers: string[]
  categories: string[]
  nextCourseId: string
  candidates: DuplicateCandidate[]
  pifor: CourseFormPifor | null
  version: number | null
  cover?: string
}

export type ValidationState = 'Validated' | 'Pending' | 'Rejected'

export interface CertificateRecord {
  id: string
  person: string
  certificate: string
  issuer: string
  obtained: string
  expires: string
  roleRelevant: boolean
  validation: ValidationState
}

export interface CertificationQueueData {
  referenceDate: string
  windowDays: number
  certificates: CertificateRecord[]
}

export type CertificateCompliance = Extract<StateKey, 'Non-Compliant' | 'At Risk' | 'Compliant'>

export type ExpiryBucket = 'Expired' | 'Within 60 days' | 'Later'

export type ComplianceNote = 'counts' | 'notRelevant' | 'onceValidated'

export interface CertificateRow extends CertificateRecord {
  row: number
  daysToExpiry: number
  expiryBucket: ExpiryBucket
  effect: CertificateCompliance
  compliance: CertificateCompliance | 'Not counted'
  note: ComplianceNote
}

export interface CertificationQueueCounts {
  pending: number
  validated: number
  all: number
  counted: number
  nonCompliant: number
  atRisk: number
  compliant: number
  notCountedPending: number
  notCountedNotRelevant: number
}

export interface CertificationQueueInitialState {
  tab: 'pending' | 'validated' | 'all'
  sort: { key: 'exp'; direction: 1 | -1 }
  pageSize: number
  filters: { compliance: string; roleRelevant: string; expiry: string }
}

export interface CertificationQueue {
  referenceDate: string
  windowDays: number
  rows: CertificateRow[]
  counts: CertificationQueueCounts
  initial: CertificationQueueInitialState
}

export interface CertificateDocument {
  name: string
  issuer: string
  person: string
  obtained: string
  expires: string
}

export interface OverdueTraining {
  courseId: string
  title: string
  due: string
}

export interface CertificationReviewExtras {
  reference: string
  document: CertificateDocument
  overdueTrainings: OverdueTraining[]
  earlierCertificates: number
}

export interface CertificationReviewData {
  referenceDate: string
  windowDays: number
  reviewer: string
  obligations: { total: number; compliant: number }
  employeeRatePercent: number
  rejectionReasons: string[]
  records: Record<string, CertificationReviewExtras>
}

export interface DocumentCheck {
  field: 'Name' | 'Issuer' | 'Person' | 'Obtained' | 'Expires'
  registered: string
  onDocument: string
  matches: boolean
}

export interface CompliancePhase {
  state: CertificateCompliance
  from: string | null
  to: string | null
}

export interface ComplianceImpact {
  obligationsTotalAfter: number
  obligationsCompliant: number
  obligationRatePercent: number
  employeeRatePercent: number
  overdueTrainings: OverdueTraining[]
}

export interface CertificationReview {
  referenceDate: string
  reviewer: string
  certificate: CertificateRow
  personId: string | null
  cost: number
  request?: CertificationRequestLink | null
  windowDays: number
  evidenceReference: string | null
  checks: DocumentCheck[] | null
  phases: CompliancePhase[]
  impact: ComplianceImpact | null
  earlierCertificates: number | null
  rejectionReasons: string[]
  hasRecord: boolean
  version: number
  registeredOn: string | null
  decidedOn: string | null
  decisionComment: string | null
  initial: { decision: ''; roleRelevant: boolean; reason: string }
}
