import type { IfcamSyncSummaryWire } from './compliance-api'

export type SyncSnapshot = Pick<IfcamSyncSummaryWire, 'id' | 'createdAt' | 'referenceDate' | 'kept' | 'added' | 'removed' | 'modifiedRecords' | 'fieldChanges' | 'exceptions' | 'quarantined'>

export interface IfcamSyncReport {
  current: SyncSnapshot
  previous: SyncSnapshot | null
  executed: boolean
  historyComplete: boolean
  exceptionsByCode: Record<string, number> | null
}

export interface ApiEvidenceRef {
  label: string
  view: string
  rowIds: string[]
  sourceRefs: string[]
}

export interface ApiReminderCourse {
  obligationId: string
  courseId: string
  title: string
  deadline: string
  state: string
  version: number
}

export interface ApiReminderRecipient {
  personId: string
  displayName: string
  courses: ApiReminderCourse[]
}

export interface ApiReminderProposal {
  type: 'REMINDER'
  dueBy: string
  recipients: ApiReminderRecipient[]
  message: string
}

export interface ApiDecisionRequest {
  requestId: string
  personName: string
  courseTitle: string
  costEur: number
  stage: string
  version: number
}

export interface ApiDecisionsProposal {
  type: 'REQUEST_DECISIONS'
  stage: 'MANAGER' | 'TRAINING' | 'FINANCE'
  requests: ApiDecisionRequest[]
}

export interface ApiOtherProposal {
  type: 'ACCEPT_RECOMMENDATIONS' | 'CERTIFICATION_REVIEW' | 'PAID_REQUEST_REVIEW'
}

export const CHART_TYPES = ['bar', 'column', 'stacked_bar', 'stacked_column', 'line', 'area', 'heatmap', 'scatter', 'funnel', 'treemap', 'sankey', 'segmented', 'kpi'] as const

export type ChartType = (typeof CHART_TYPES)[number]

export const CHART_UNITS = ['count', 'hours', 'percent', 'currency', 'none'] as const

export type ChartUnit = (typeof CHART_UNITS)[number]

export type ChartCell = string | number | boolean | null

export interface ApiChart {
  id: string
  type: ChartType
  title: string
  note?: string
  unit: ChartUnit
  x: string
  y: string[]
  series?: string | null
  columns?: string[]
  rows: (ChartCell[] | Record<string, ChartCell>)[]
  truncated?: boolean
}

export interface ApiAssistantAnswer {
  speech?: string
  ifcamSync?: IfcamSyncReport
  investigationId: string
  mode: string
  answer: string
  evidence: ApiEvidenceRef[]
  dataAsOf: string | null
  followUps?: string[]
  proposal?: ApiReminderProposal | ApiDecisionsProposal | ApiOtherProposal
  charts?: ApiChart[]
}

export interface ApiAskedAnswer extends ApiAssistantAnswer {
  conversationId: string
  turnId?: string
}

export interface AskEvidence {
  label: string
  sources: string[]
}

export interface ReminderCourse {
  courseId: string
  title: string
  deadline: string
}

export interface ReminderRecipient {
  personId: string
  name: string
  courses: ReminderCourse[]
}

export interface ReminderDraft {
  dueBy: string
  message: string
  recipients: ReminderRecipient[]
}

export interface DecisionRequest {
  requestId: string
  personName: string
  courseTitle: string
  costEur: number
  target: { stage: string; version: number }
}

export interface AnswerChart {
  id: string
  type: ChartType
  title: string
  note?: string
  unit: ChartUnit
  x: string
  y: string[]
  series: string | null
  columns: string[]
  rows: ChartCell[][]
  truncated: boolean
}

export interface AskReply {
  speech?: string
  ifcamSync?: IfcamSyncReport
  paragraphs: string[]
  evidence: AskEvidence[]
  dataAsOf: string | null
  reminder: ReminderDraft | null
  decisions: DecisionRequest[]
  followUps: string[]
  charts: AnswerChart[]
}

export interface AskedReply {
  reply: AskReply
  conversationId: string
  turnId: string | null
}

export type AskActivity = 'list_views' | 'describe_view' | 'run_sql' | 'build_chart' | 'build_report' | 'review_certification_files' | 'get_ifcam_sync' | 'run_ifcam_sync' | 'other'

export type AskOutcome = 'success' | 'rejected' | 'failed'

export interface AskProgress {
  activity: AskActivity
  outcome: AskOutcome
  elapsedMs: number
}
