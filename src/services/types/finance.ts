import type { ApprovalRole, Money } from './manager'

export type FinanceDecision = 'Approved' | 'Rejected'

export interface FinanceRow {
  id: string
  person: string
  businessUnit: string
  course: string
  cost: Money
  reachedFinance: string
  decided: string
  decision: FinanceDecision
}

export interface FinanceInbox {
  waitingForFinance: number
  paidWithTraining: number
  paidWithManagers: number
}

export interface FinanceApprovalsData {
  referenceDate: string
  inbox: FinanceInbox
  rows: FinanceRow[]
}

export interface FinanceApprovals extends FinanceApprovalsData {
  decidedApproved: number
  decidedTotal: Money
  decidedDates: string[]
}

export interface FinanceStep {
  role: ApprovalRole
  date: string
  approvalRef: string
}

export interface FinanceRequestRecord {
  requestId: string
  courseId: string
  durationHours: number | null
  catalogueCost: Money
  costCentre: string | null
  sent: string
  justification: string
  steps: FinanceStep[]
  priceEvidence: { catalogueRow: number; requestRow: number }
}

export interface FinanceRequestDetail {
  row: FinanceRow
  detail: FinanceRequestRecord | null
}
