import type { AnswerChart, ApiChart } from './ask'

export const REPORT_IDS = ['compliance_overview', 'requests_pipeline', 'learning_activity', 'catalogue', 'certifications', 'ifcam_history', 'team_overview', 'finance_spend', 'my_progress'] as const

export type ReportId = (typeof REPORT_IDS)[number]

export interface ApiReportSummary {
  id: string
  title: string
  description: string
}

export interface ApiReportList {
  reports: ApiReportSummary[]
}

export interface ApiReport {
  id: string
  title: string
  dataAsOf: string | null
  from: string | null
  to: string | null
  charts: ApiChart[]
}

export interface ReportRange {
  from: string
  to: string
}

export interface ReportSummary {
  id: ReportId
  title: string
  description: string
}

export interface ReportDetail {
  id: ReportId
  title: string
  dataAsOf: string | null
  from: string | null
  to: string | null
  charts: AnswerChart[]
}

export interface Report extends ReportDetail {
  description: string
}
