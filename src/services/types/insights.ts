export interface InsightCourse {
  id: string
  title: string
  provider: string | null
  category: string | null
  duration: string | null
}

export interface InsightFact {
  label: string
  value: string
}

export interface ApprovalBriefFacts {
  requester: string
  request: { id: string; requestedCost: string; sent: string | null }
  course: { id: string; title: string; provider: string | null }
  cataloguePrice: string | null
  completedOn: string | null
  assignment: string | null
  activity: string | null
  otherRequests: string[]
  justification: string | null
  candidates: InsightCourse[]
}

export interface ApprovalBrief {
  lead: string
  alternatives: { courseId: string; why: string }[]
}

export interface SyncSummaryFacts {
  kept: number
  added: number
  removed: number
  exceptions: number
  fieldChanges: number
  causes: { cause: string; count: number }[]
  exceptionTypes: { type: string; count: number }[]
}

export interface SyncSummary {
  subtitle: string
  insight: string
}

export interface KpiNarrativeFacts {
  kpi: { title: string; value: string; how: string }
  rows: InsightFact[]
  scope: string
  period: string
}

export interface KpiNarrative {
  narrative: string
}

export interface ExplanationFacts {
  question: string
  facts: InsightFact[]
}

export interface Explanation {
  paragraphs: string[]
}

export interface DashboardFilterFacts {
  text: string
  businessUnits: string[]
  referenceDate: string
}

export interface DashboardFilterReading {
  understood: boolean
  businessUnit: string | null
  population: 'all' | 'internal' | 'external' | null
  from: string | null
  to: string | null
}

export type MandatoryState = 'due' | 'overdue' | 'completed'

export interface CatalogueSearchCourse extends InsightCourse {
  cost: string
  mandatory: MandatoryState | null
}

export interface CatalogueSearchFacts {
  query: string
  courses: CatalogueSearchCourse[]
}

export interface CatalogueSearch {
  note: string
  results: { courseId: string; why: string }[]
}

export interface CourseDescriptionFacts {
  title: string
  provider: string | null
  category: string | null
  duration: string | null
  pifor: string | null
  sessions: string[]
}

export interface CourseDescription {
  description: string
}

export interface CourseDuplicatesFacts {
  title: string
  candidates: { id: string; title: string; provider: string | null }[]
}

export interface CourseDuplicates {
  duplicates: { courseId: string; kind: 'same title' | 'similar title' }[]
}

export interface CertificateReading {
  name: string | null
  issuer: string | null
  person: string | null
  obtained: string | null
  expires: string | null
}

export interface InsightFacts {
  'approval-brief': ApprovalBriefFacts
  'sync-summary': SyncSummaryFacts
  'kpi-narrative': KpiNarrativeFacts
  explanation: ExplanationFacts
  'dashboard-filter': DashboardFilterFacts
  'catalogue-search': CatalogueSearchFacts
  'course-description': CourseDescriptionFacts
  'course-duplicates': CourseDuplicatesFacts
}

export interface InsightResults {
  'approval-brief': ApprovalBrief
  'sync-summary': SyncSummary
  'kpi-narrative': KpiNarrative
  explanation: Explanation
  'dashboard-filter': DashboardFilterReading
  'catalogue-search': CatalogueSearch
  'course-description': CourseDescription
  'course-duplicates': CourseDuplicates
}

export type InsightKind = keyof InsightFacts
