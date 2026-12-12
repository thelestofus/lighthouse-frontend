export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface ImportCountsWire {
  rowsRead: number
  accepted: number
  rejected: number
  unmatched: number | null
  added: number
  updated: number
  skipped: number
  rowsWithWarnings: number
}

export interface ImportFileWire {
  id: string
  position: number
  fileName: string
  datasetType: string | null
  datasetKind: 'REFERENCE' | 'COMPLEMENTARY' | null
  status: 'PENDING' | 'PROCESSED' | 'REJECTED'
  counts: ImportCountsWire
}

export interface ImportBatchSummaryWire {
  id: string
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED'
  filesTotal: number
  filesProcessed: number
  totals: ImportCountsWire
}

export interface ImportBatchWire extends ImportBatchSummaryWire {
  failure: string | null
  files: ImportFileWire[]
}

export interface ImportDiagnosticWire {
  id: number
  fileName: string
  rowNumber: number | null
  severity: 'ERROR' | 'WARNING' | 'INFO'
  code: string
  rawValue: string | null
  outcome: string
  detail: string
}

export interface UnmatchedRowWire {
  fileId: string
  fileName: string
  rowNumber: number
  status: 'UNRESOLVED' | 'CONFLICT'
  provider: string
  sourceEmail: string | null
  contentId: string | null
  contentName: string | null
  activityDate: string | null
  observedHours: number | null
  completed: boolean
}

export interface AuditEntryWire {
  id: string
  date: string
  time: string
  actor: string
  role: string
  eventType: string
  targetType: string
  targetId: string
  outcome: string
  before: string | null
  after: string | null
  details: Record<string, string>
  sourceFile?: string | null
  sourceRow?: string | null
  period?: string | null
}

export interface AuditPageWire {
  referenceDate: string
  entries: AuditEntryWire[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface ScenarioParametersWire {
  referenceDate: string
  reportingStart: string
  reportingEnd: string
  shortCourseMaxHours: number
  trainingWarningDaysShort: number
  trainingWarningDaysLong: number
  certificationWarningDays: number
  roleRegexMode: string
  currency: string
}

export interface ScenarioWire {
  id: string
  name: string
  kind: 'BASELINE' | 'SIMULATION'
  parameters: ScenarioParametersWire
  currentRun: { rates: { employee: { value: number } } } | null
  parametersChangedBy: string | null
  parametersChangedAt: string | null
}

export interface IfcamSyncSummaryWire {
  id: string
  scenarioId: string
  referenceDate: string
  status: string
  kept: number
  added: number
  removed: number
  exceptions: number
  fieldChanges: number
  quarantined: number
  modifiedRecords: number
  changesByField: Record<string, number>
  causes: Record<string, number>
  normalization: Record<string, number>
  downloads: { directory: string; changeReport: string }
  createdBy: string
  createdAt: string
}

export interface IfcamChangeWire {
  externalId: string
  type: 'Added' | 'Removed' | 'Modified'
  field: string
  before: string
  after: string
  cause: string
}

export interface IfcamChangeTraceWire {
  changeOrder: number
  externalId: string
  action: 'Added' | 'Removed' | 'Modified'
  field: string
  before: string
  after: string
  cause: string
  movementId: string | null
  sourceFile: string | null
  sourceRow: number | null
}

export interface IfcamExceptionWire {
  externalId: string
  code: string
  field: string
  detail: string
}

export interface IfcamSyncDetailWire {
  summary: IfcamSyncSummaryWire
  changes: IfcamChangeWire[]
  exceptionList: IfcamExceptionWire[]
}

export interface PlatformActivityWire {
  provider: string
  records: number
  lastActivityOn: string | null
  hours: number | null
}

export type RunResultWire = 'PASSED' | 'FAILED' | 'NOT_EXECUTED'

export interface AcceptanceCaseResultWire {
  caseId: string
  role: string
  result: RunResultWire
  observed: string
  evidence: string
}

export interface AcceptanceRunWire {
  runId: string
  executedAt: string
  environment: string
  recordedBy: string
  cases: AcceptanceCaseResultWire[]
}

export interface AiQualityItemWire {
  position: number
  role: string
  language: string
  question: string
  metric: string
  scope: string
  expected: string
  actual: string
  matched: boolean | null
  evidence: string
}

export interface AiQualityRunWire {
  runId: string
  executedAt: string
  mode: string
  environment: string
  recordedBy: string
  items: AiQualityItemWire[]
  counts: { total: number; matched: number; mismatched: number; notExecuted: number }
}
