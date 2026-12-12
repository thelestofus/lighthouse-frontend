import type { StateKey } from '../components/StateBadge/StateBadge'
import { apiJson } from './api'
import type { PlatformActivityWire } from './types/compliance-api'
import type {
  CompletedTraining,
  DeadlineOrigin,
  Evidence,
  ObligationsResponse,
  PersonContext,
  Scalar,
  Templated,
  TodoTraining,
  TrainingSummary,
  Value,
} from './types/employee-learning'

export interface ApiProvenance {
  batchId: string
  fileId: string
  fileName: string
  rowNumber: number
  outcome: string
}

export interface ApiEvidence {
  id: string
  courseId: string
  referenceDate: string
  due: string
  origin: string
  windowDays: number
  completedOn: string | null
  activity: ApiProvenance[]
  catalogue: ApiProvenance | null
}

export interface ApiTodo {
  id: string
  title: string
  provider: string | null
  trainingStatus: StateKey
  due: string
  origin: string
  durationHours: number | null
  state: StateKey
  evidenceId: string
}

export interface ApiCompleted {
  id: string
  title: string
  provider: string | null
  completedOn: string | null
  due: string
  durationHours: number | null
  state: StateKey
  evidenceId: string
}

export interface ApiObligations {
  context: PersonContext
  summary: TrainingSummary
  todo: ApiTodo[]
  completed: ApiCompleted[]
  evidence: ApiEvidence[]
}

export function fetchMyObligations(): Promise<ApiObligations> {
  return apiJson<ApiObligations>('/api/compliance/me/obligations')
}

export function fetchMyPlatformActivity(): Promise<PlatformActivityWire[]> {
  return apiJson<PlatformActivityWire[]>('/api/compliance/me/platform-activity')
}

const DAY_MS = 86_400_000
const PROVIDER_NAMES: Record<string, string> = { LinkedIn: 'LinkedIn Learning' }

function date(value: string): Scalar {
  return { type: 'date', value }
}

function template(text: string, ...values: Value[]): Templated {
  return { type: 'template', template: text, values }
}

function shiftDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10)
}

export function providerName(provider: string | null): string {
  return provider === null ? '' : (PROVIDER_NAMES[provider] ?? provider)
}

function origin(value: string): DeadlineOrigin {
  return value === 'ENTRY_PLUS_DAYS' ? 'Entry date + 30 days' : 'Assignment target date'
}

function todoExplanation(row: ApiTodo, evidence: ApiEvidence): Value {
  if (evidence.origin === 'ENTRY_PLUS_DAYS') return { type: 'label', value: 'Entry date + initial period. No IFCAM registration end exists for these courses.' }
  const days: Scalar = { type: 'integer', value: evidence.windowDays }
  if (row.state === 'Non-Compliant') return template('Target date of the mandatory assignment. It has passed, so the training is Non-Compliant since {0}.', date(shiftDays(evidence.due, 1)))
  if (row.state === 'At Risk') {
    const atRiskSince = date(shiftDays(evidence.due, -evidence.windowDays))
    return template('Assignment target date. The duration is missing, so the {0}-day window for courses up to 20 h applies: At Risk since {1}, Non-Compliant from {2}.', days, atRiskSince, date(shiftDays(evidence.due, 1)))
  }
  return template('Assignment target date. It is outside the {0}-day warning window, so it is Compliant. It becomes At Risk on {1}.', days, date(shiftDays(evidence.due, -evidence.windowDays)))
}

function sources(evidence: ApiEvidence): Templated[] {
  const provenance = [...evidence.activity, ...(evidence.catalogue ? [evidence.catalogue] : [])]
  const unique = new Map(provenance.map((item) => [`${item.fileName}:${item.rowNumber}`, item]))
  return [...unique.values()].map((item) => template('{0}, row {1}', item.fileName, { type: 'integer', value: item.rowNumber }))
}

function toEvidence(evidence: ApiEvidence, headline: string, how: Value): Evidence {
  return { id: evidence.id, heading: 'Where this comes from', headline: date(headline), how, records: [], sources: sources(evidence), referenceDate: evidence.referenceDate }
}

function isCatalogueCourse(evidenceById: Map<string, ApiEvidence>, evidenceId: string): boolean {
  return evidenceById.get(evidenceId)?.catalogue != null
}

function completedExplanation(evidence: ApiEvidence): Value {
  return template('IFCAM first completion date. It is before the deadline, the IFCAM end of registration {0}, so the training is Completed.', date(evidence.due))
}

export function mapObligations(response: ApiObligations): ObligationsResponse {
  const evidenceById = new Map(response.evidence.map((item) => [item.id, item]))
  const todoRows = response.todo.filter((row) => isCatalogueCourse(evidenceById, row.evidenceId))
  const completedRows = response.completed.filter((row) => isCatalogueCourse(evidenceById, row.evidenceId))
  const todo: TodoTraining[] = todoRows.map((row) => ({
    id: row.id,
    title: row.title,
    provider: providerName(row.provider),
    percentComplete: 0,
    due: row.due,
    origin: origin(row.origin),
    durationHours: row.durationHours,
    state: row.state,
    evidenceId: row.evidenceId,
  }))
  const completed: CompletedTraining[] = completedRows.map((row) => ({
    id: row.id,
    title: row.title,
    provider: providerName(row.provider),
    completedOn: row.completedOn ?? row.due,
    due: row.due,
    durationHours: row.durationHours,
    state: row.state,
    evidenceId: row.evidenceId,
  }))
  const evidence: Evidence[] = [
    ...todoRows.flatMap((row) => {
      const found = evidenceById.get(row.evidenceId)
      return found ? [toEvidence(found, row.due, todoExplanation(row, found))] : []
    }),
    ...completedRows.flatMap((row) => {
      const found = evidenceById.get(row.evidenceId)
      return found ? [toEvidence(found, row.completedOn ?? row.due, completedExplanation(found))] : []
    }),
  ]
  const summary: TrainingSummary = { ...response.summary, completed: completed.length, total: completed.length + todo.length }
  return { context: response.context, summary, todo, completed, evidence }
}
