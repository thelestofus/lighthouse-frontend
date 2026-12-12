import type { StateKey } from '../../components/StateBadge/StateBadge'

export interface DateRange {
  from: string
  to: string
}

export type PopulationCategory = 'KLx_Int' | 'KLx_Ext'

export interface DashboardScope {
  businessUnit: string | null
  category: PopulationCategory | null
  period: DateRange | null
  personId?: string
  personName?: string
}

export type KpiKey = 'req' | 'impl' | 'rate' | 'hours' | 'avg' | 'dist' | 'part' | 'status' | 'comp'

export type KpiUnit = 'count' | 'percent' | 'hours' | 'records'

export interface EvidenceRow {
  label: string
  value: number
  digits: number
}

export interface DashboardKpi {
  key: KpiKey
  kpi?: string
  title: string
  unit: KpiUnit
  value: number | null
  how: string
  rows: EvidenceRow[]
  source: string | null
  narrative: string | null
}

export interface CourseRateRange {
  from: number
  to: number
}

export interface ObligationsSummary {
  rate: number | null
  count: number
  total: number
  courseRate: CourseRateRange | null
}

export interface ComplianceHeadline {
  rate: number | null
  people: number
  population: number
  hoursToClear: number
  nonCompliant: number
  atRisk: number
  compliant: number
  unresolved: number
  obligations: ObligationsSummary
}

export interface TrainingStatusCounts {
  completed: number
  notCompleted: number | null
  inProgress: number
  notStarted: number
  missingHours: number
}

export interface DashboardScopeData {
  headline: ComplianceHeadline
  status: TrainingStatusCounts | null
  kpis: DashboardKpi[]
}

export interface BusinessUnitRow {
  id: string
  name: string
  activePeople: number
  compliantRate: number | null
  compliant: number
  determinable: number
  hoursToClear: number | null
  hoursPerNonCompliant: number | null
}

export interface DashboardCoverage {
  ifcamExtract: string
  linkedin: DateRange
  pluralsight: string
}

export interface DashboardFixture {
  referenceDate: string
  interval: DateRange
  coverage: DashboardCoverage
  filterExample: string
  scopes: Record<string, DashboardScopeData>
  businessUnits: BusinessUnitRow[]
}

export interface DashboardData {
  referenceDate: string
  interval: DateRange
  reportingInterval: DateRange
  coverage: DashboardCoverage
  filterExample: string
  scope: DashboardScopeData
  businessUnits: BusinessUnitRow[]
  filterable: DashboardFilterable
}

export interface DashboardFilterable {
  businessUnits: string[]
  population: boolean
  period: boolean
}

export interface TraceSource {
  fileName: string
  rowNumber: number
}

export interface TraceRecord {
  type: 'OBLIGATION' | 'PERSON' | 'ACTIVITY'
  id: string
  courseId: string | null
  status: string
  inNumerator: boolean | null
  hours: number | null
  date: string | null
  sources: TraceSource[]
}

export interface KpiTrace {
  kpi: string
  value: number
  numerator: number | null
  denominator: number | null
  records: TraceRecord[]
  total: number
}

export type SyncStep = 'ready' | 'running' | 'done'

export type ChangeType = Extract<StateKey, 'Added' | 'Removed' | 'Modified'>

export interface SyncInput {
  title: string
  file: string
  count: { value: number; unit: 'rows' | 'scenarios' } | null
}

export interface SyncRunStep {
  label: string
  rowsCompared: number
  progressPercent: number
  durationMs: number
}

export interface SyncCause {
  key: string
  title: string
  count: number
  why: string
}

export interface FieldChange {
  id: string
  externalId: string
  field: string
  type: ChangeType
  before: string
  after: string
  hr: string
  rule: string
  cause: string
}

export interface ChangeTrace {
  id: string
  externalId: string
  type: ChangeType
  field: string
  before: string
  after: string
  cause: string
  movementId: string | null
  sourceFile: string | null
  sourceRow: number | null
}

export interface ChangeTracePage {
  items: ChangeTrace[]
  page: number
  totalPages: number
  total: number
}

export interface ChangeTraceFilter {
  externalId: string
  field: string
}

export type ExceptionStatus = 'Needs a decision' | 'Open question' | 'Held back' | 'Reported'

export interface SyncException {
  id: string
  kind: string
  people: number
  status: ExceptionStatus | null
  rule: string
  outcome: string
  source: string
}

export interface DownloadFact {
  label: string
  value: string | number
}

export interface DownloadSpec {
  columns: string[]
  facts: DownloadFact[]
}

export interface SyncResult {
  kept: number
  added: number
  removed: number
  exceptions: number
  fieldChanges: number
  insight: string | null
  causes: SyncCause[]
  changes: FieldChange[]
  exceptionList: SyncException[]
}

export interface SyncData {
  syncId?: string
  referenceDate: string | null
  previousDirectoryDate: string | null
  hrExportDate: string | null
  inputs: SyncInput[]
  manualEffortPersonDays: number | null
  run: { steps: SyncRunStep[] }
  result: SyncResult
  downloads: { directory: DownloadSpec; changeReport: DownloadSpec }
  initial: { step: SyncStep; lineId: string; exceptionId: string }
}

export type ImportDataset = 'Reference' | 'Complementary'

export interface ImportFile {
  id: string
  title: string
  fileName: string
  dataset: ImportDataset
  rowsRead: number
  accepted: number
  unmatched: number
  secondImport: { added: number; skipped: number }
}

export interface UnmatchedActivity {
  courseId: string | null
  course: string | null
  date: string | null
  hours: number | null
  completed: boolean
}

export interface ImportDiagnostic {
  id: string
  type: string
  file: string
  row: number | null
  raw: string
  rawValues?: string[]
  outcome: string
  rule: string
  next: string
  activity?: UnmatchedActivity
}

export interface UnresolvedPeople {
  count: number
  how: string
  file: string
  sampleRows: number[]
  moreRows: number
}

export interface ImportsData {
  files: ImportFile[]
  diagnostics: ImportDiagnostic[]
  unresolved: UnresolvedPeople
  uploadHints: string[]
  initial: { fileId: string; diagnosticId: string }
}

export type ImportFileStatus = 'All rows accepted' | 'Has unmatched rows'

export type RuleUnit = 'hours' | 'days'

export interface RuleParameter {
  id: string
  label: string
  value: number
  unit: RuleUnit
}

export interface RuleNotification {
  label: string
  options: string[]
  value: string
  changedBy: string | null
  changedAt: string | null
}

export interface ScenarioChoice {
  id: string
  name: string
}

export interface RuleScenario {
  id: string | null
  name: string
  editable: boolean
  changedBy: string | null
  changedAt: string | null
}

export interface RuleDefaults {
  referenceDate: string
  values: number[]
  notification: string
}

export interface ScenarioSubmission {
  scenarioId: string | null
  referenceDate: string
  values: Record<string, number>
}

export interface AffectedObligation {
  person: string
  courseId: string
  course: string
  due: string
}

export interface RuleEvidence {
  value: number
  how: string
  sources: string[]
}

export interface RulePreview {
  date: string
  comparedWith: string | null
  becomeAtRisk: number
  becomeNonCompliant: number
  peopleToAtRisk: number
  employeeRate: number
  affected: AffectedObligation[]
  moreAffected: number
  evidence: RuleEvidence | null
}

export interface RulesData {
  referenceDates: string[]
  initial: { dateIndex: number; savedDateIndex: number }
  parameters: RuleParameter[]
  notification: RuleNotification
  previews: RulePreview[]
  scenario: RuleScenario
  scenarios: ScenarioChoice[] | null
  defaults: RuleDefaults
}

export type AuditRole = 'Employee' | 'Manager' | 'Training' | 'Finance' | 'System'

export type AuditPeriod = 'Last 7 days' | '8 to 14 days ago' | '15 to 30 days ago'

export interface AuditEntry {
  id: string
  date: string
  time: string | null
  actor: string
  actorNote: string | null
  role: AuditRole
  eventType: string
  event: string
  before: string
  after: string
  sourceFile: string
  sourceRow: string
  period: AuditPeriod
  sourcePeriod?: string | null
  eventValues?: (string | number)[]
  afterValues?: (string | number)[]
}

export interface AuditData {
  referenceDate: string
  entries: AuditEntry[]
  exportColumns: string[]
  initial: { entryId: string }
}

export interface AttackLayer {
  layer: string
  what: string
  stopped: number
}

export interface ModelUse {
  task: string
  model: string
  effort: 'low' | 'medium' | 'high'
}

export interface QualityItem {
  position: number
  role: string
  language: string
  question: string
  metric: string
  expected: string
  actual: string
  matched: boolean | null
}

export interface QualityRun {
  executedAt: string
  mode: string
  environment: string
  counts: { total: number; matched: number; mismatched: number; notExecuted: number }
  items: QualityItem[]
}

export interface QualityData {
  evaluatedOn: string
  answers: { total: number; matched: number; regenerated: number }
  attacks: { tried: number; stopped: number }
  layers: AttackLayer[]
  speed: { medianSeconds: number; slowestFivePercentSeconds: number; costPerAnswer: { amount: number; currency: 'USD' } }
  models: ModelUse[]
  sentToModel: string[]
  neverSent: string[]
}

export type AcceptanceResult = Extract<StateKey, 'Passed' | 'Failed' | 'Not executed'>

export type AcceptanceRole = 'Employee' | 'Manager' | 'Training' | 'Finance'

export interface AcceptanceCase {
  id: string
  area: string
  roles: AcceptanceRole[]
  result: AcceptanceResult
  observed: string
  evidence?: string
}

export interface AcceptanceSummary {
  total: number
  passed: number
  failed: number
  notExecuted: number
}

export interface RunInfo {
  executedAt: string
  environment: string
}

export interface AcceptanceData {
  evaluatedOn: string
  cases: AcceptanceCase[]
  reportColumns: string[]
  run?: RunInfo | null
}

export interface AcceptanceHistoryItem {
  date: string
  time: string | null
  who: string
  what: string
  state: AcceptanceResult
}

export interface AcceptanceEvidenceFile {
  id: 'report' | 'changes'
  name: string
  meta: string
}

export interface CsvPreview {
  fileName: string
  columns: string[]
  rows: string[][]
  note: string
}

export interface AcceptanceDetailBody {
  lastRun: string
  referenceDate: string
  given: string
  when: string
  then: string[]
  outcome: { summary: string; directoryFile: string; changeReport: string; exceptions: string }
  failure: { title: string; emptyManagerPeople: number; paragraphs: string[] }
  evidence: AcceptanceEvidenceFile[]
  history: AcceptanceHistoryItem[]
  previews: { report: CsvPreview; changes: CsvPreview }
}

export interface AcceptanceDetailFixture extends AcceptanceDetailBody {
  id: string
}

export interface AcceptanceDetail {
  summary: AcceptanceCase
  detail: AcceptanceDetailBody | null
}

export type ImportBatchStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED'

export interface ImportProgress {
  batchId: string
  status: ImportBatchStatus
  filesTotal: number
  filesProcessed: number
}
