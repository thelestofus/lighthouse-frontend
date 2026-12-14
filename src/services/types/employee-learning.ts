import type { StateKey } from '../../components/StateBadge/StateBadge'

export type Scalar =
  | { type: 'date'; value: string }
  | { type: 'duration'; hours: number }
  | { type: 'hours'; hours: number; digits: number }
  | { type: 'percent'; value: number }
  | { type: 'integer'; value: number }
  | { type: 'label'; value: string }

export interface Templated {
  type: 'template'
  template: string
  values: Value[]
}

export interface EvidenceLink {
  type: 'evidence'
  evidenceId: string
  value: Scalar
}

export type Value = string | Scalar | EvidenceLink | Templated

export interface EvidenceRecord {
  label: Value
  value: Value
}

export interface Evidence {
  id: string
  heading: 'Where this comes from' | 'Learning path progress'
  headline: Value
  how: Value
  records: EvidenceRecord[]
  sources: (string | Templated)[]
  referenceDate: string | null
}

export type ObligationsResponse = Pick<MyTrainingView, 'context' | 'summary' | 'todo' | 'completed' | 'evidence'>

export type SortDirection = 1 | -1

export interface TableSort {
  column: string
  direction: SortDirection
}

export interface PersonContext {
  role: 'Employee'
  person: string
  manager: string
  referenceDate: string
}

export type DeadlineOrigin = 'Entry date + 30 days' | 'Assignment target date'

export interface TodoTraining {
  id: string
  title: string
  provider: string
  percentComplete: number
  due: string
  origin: DeadlineOrigin
  durationHours: number | null
  state: StateKey
  evidenceId: string
}

export interface CompletedTraining {
  id: string
  title: string
  provider: string
  completedOn: string
  due: string
  durationHours: number | null
  state: StateKey
  evidenceId: string
}

export interface Recommendation {
  id: string
  title: string
  provider: string
  durationHours: number | null
  courseId?: string
  recommendedBy?: string
  recommendedOn?: string
}

export interface ModuleCompletion {
  activityId: string
  count: number
}

export interface VoluntaryEnrolment {
  id: string
  courseId: string
  title: string
  provider: string
  durationHours: number | null
  enrolledOn: string
}

export interface PathModule {
  mandatory?: boolean
  number: number
  code: string
  courseId: string
  title: string
  provider: string
  state: StateKey
  completedOn: string | null
  evidence: 'Supplementary activity' | null
  completion: ModuleCompletion | null
}

export interface LearningPath {
  id: string
  title: string
  assignedOn: string
  dueOn: string
  mandatoryModules: number
  completedModules: number
  percent: number | null
  state: StateKey
  evidenceId: string
  modules: PathModule[]
}

export interface PlatformActivity {
  records: number
  lastActivityOn: string | null
  hours: number | null
}

export interface PlatformAccess {
  platform: string
  licenceState: StateKey
  renewal: string | null
  seenInExports: boolean | null
  records: number | null
  lastAccess: string | null
  activity: PlatformActivity | null
  mandatory: { total: number; completed: number; open: number }
  licenceEvidenceId: string | null
  recordsEvidenceId: string | null
}

export interface TrainingSummary {
  completed: number
  total: number
  overdue: number
  dueSoon: number
  dueSoonDays: number
}

export type MyTrainingTabKey = 'todo' | 'rec' | 'vol' | 'path' | 'done' | 'acc'

export interface MyTrainingTab {
  key: MyTrainingTabKey
  count: number
}

export interface MyTrainingInitialState {
  tab: MyTrainingTabKey
  pageSize: number
  sorts: { todo: TableSort; done: TableSort }
  openPanel: string | null
  openModal: string | null
  acceptedRecommendations: string[]
  toast: string | null
}

export interface MyTrainingView {
  context: PersonContext
  summary: TrainingSummary
  tabs: MyTrainingTab[]
  initial: MyTrainingInitialState
  todo: TodoTraining[]
  recommendations: Recommendation[]
  paths: LearningPath[]
  completed: CompletedTraining[]
  voluntary: VoluntaryEnrolment[]
  access: PlatformAccess[]
  openOnPlatformWithoutLicence: { platform: string; count: number }
  evidence: Evidence[]
}

export type NotificationKind = 'Recommendation' | 'Compliance change' | 'Certificate' | 'Request' | 'Assignment' | 'Reminder' | 'Notification'

export interface NotificationBadge {
  state: StateKey
  label: string | null
}

export interface NotificationItem {
  id: string
  date: string
  title: Value
  kind: NotificationKind
  target: { screen: string; id: string | null }
  openLabel: Value
  badge: NotificationBadge | null
  unread: boolean
}

export interface NotificationsInitialState {
  filter: 'all' | 'unread'
  read: string[]
  openModal: string | null
  toast: string | null
}

export interface NotificationsView {
  initial: NotificationsInitialState
  items: NotificationItem[]
}

export type AssistantTopicKey = 'why' | 'na' | 'deny' | 'inj' | 'down'

export interface PlanItem {
  courseId: string
  title: string
  hours: number
}

export type AssistantBlock =
  | { type: 'paragraph'; text: Value }
  | { type: 'note'; icon: 'bang' | 'question'; lead: string | null; text: string }
  | { type: 'lines'; lines: { label: Value; value: Value }[] }
  | { type: 'plan'; items: PlanItem[] }

export interface AssistantAnswer {
  question: string
  blocks: AssistantBlock[]
  trace: string[]
  scope: Value
  evidenceIds: string[]
}

export interface SinceLastVisit {
  date: string
  items: Value[]
}

export interface PlanProposal {
  courseIds: string[]
  totalHours: number
  dueDate: string
}

export interface AssistantInitialState {
  topic: AssistantTopicKey
  planned: boolean
  openPanel: string | null
  openModal: string | null
}

export interface AssistantView {
  context: PersonContext
  initial: AssistantInitialState
  sinceLastVisit: SinceLastVisit
  topics: AssistantTopicKey[]
  chips: { key: AssistantTopicKey; label: string }[]
  answers: Record<AssistantTopicKey, AssistantAnswer>
  plan: PlanProposal
  evidence: Evidence[]
}
