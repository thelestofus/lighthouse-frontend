import type { ApprovalRole, CertificationRef, Money, StepStatus } from './manager'

export type FinanceDecision = 'Approved' | 'Rejected' | 'Pending'

export interface FinanceRow {
  id: string
  person: string
  businessUnit: string
  course: string
  certification?: CertificationRef | null
  cost: Money
  reachedFinance: string | null
  decided: string | null
  decision: FinanceDecision
}

export interface FinanceTarget {
  stage: string
  version: number
}

export interface FinanceInbox {
  waitingForFinance: number
  paidWithTraining: number | null
  paidWithManagers: number | null
}

export interface FinanceApprovalsData {
  referenceDate: string
  inbox: FinanceInbox
  rows: FinanceRow[]
  pending?: FinanceRow[]
}

export interface FinanceApprovals extends FinanceApprovalsData {
  pending: FinanceRow[]
  decidedApproved: number
  decidedTotal: Money
  decidedDates: string[]
}

export interface FinanceStep {
  role: ApprovalRole
  date: string | null
  approvalRef: string | null
  status?: StepStatus
}

export type FinanceDecisionKind = 'APPROVE' | 'REJECT'

export interface FinanceRequestRecord {
  requestId: string
  courseId: string
  durationHours: number | null
  catalogueCost: Money | null
  costCentre: string | null
  sent: string
  justification: string
  steps: FinanceStep[]
  priceEvidence: { catalogueRow: number; requestRow: number } | null
}

export interface FinanceRequestDetail {
  row: FinanceRow
  detail: FinanceRequestRecord | null
  target: FinanceTarget | null
}
