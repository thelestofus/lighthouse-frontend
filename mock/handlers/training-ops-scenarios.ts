import { randomUUID } from 'node:crypto'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { readSample } from './training-ops-samples.ts'

interface Parameters {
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

interface Scenario {
  id: string
  name: string
  kind: string
  parameters: Parameters
  currentRun: unknown
  parametersChangedBy: string | null
  parametersChangedAt: string | null
}

const NUMERIC_FIELDS = ['shortCourseMaxHours', 'trainingWarningDaysShort', 'trainingWarningDaysLong', 'certificationWarningDays'] as const
const COPY_CHANGER = 'training.demo'
const copies: Scenario[] = []

function baseline(): Scenario {
  return { ...readSample<Scenario[]>('scenarios.json')[0], parametersChangedBy: null, parametersChangedAt: null }
}

function markChanged(scenario: Scenario): void {
  scenario.parametersChangedBy = COPY_CHANGER
  scenario.parametersChangedAt = new Date().toISOString()
}

function all(): Scenario[] {
  return [baseline(), ...copies]
}

function find(id: string | undefined): Scenario | undefined {
  return all().find((scenario) => scenario.id === id)
}

function bodyOf(request: MockRequest): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(request.body.toString('utf8'))
    return typeof value === 'object' && value !== null ? { ...value } : {}
  } catch {
    return {}
  }
}

function invalidField(body: Record<string, unknown>): string | null {
  return NUMERIC_FIELDS.find((field) => !Number.isInteger(body[field]) || Number(body[field]) <= 0) ?? null
}

function create(request: MockRequest): MockReply {
  const name = bodyOf(request).name
  if (typeof name !== 'string' || name.trim() === '') return { status: 400, body: 'A name is required.' }
  const copy: Scenario = { ...baseline(), id: randomUUID(), name, kind: 'SIMULATION' }
  copies.push(copy)
  return { status: 201, body: copy }
}

function editable(request: MockRequest): Scenario | MockReply {
  const scenario = find(request.params.scenarioId)
  if (!scenario) return { status: 404, body: 'Scenario not found.' }
  return scenario.kind === 'BASELINE' ? { status: 409, body: 'The baseline cannot be changed.' } : scenario
}

function isReply(value: Scenario | MockReply): value is MockReply {
  return 'status' in value
}

function updateParameters(request: MockRequest): MockReply {
  const scenario = editable(request)
  if (isReply(scenario)) return scenario
  const body = bodyOf(request)
  const field = invalidField(body)
  if (field) return { status: 400, body: `${field} must be a positive whole number.` }
  scenario.parameters = { ...scenario.parameters, ...body }
  markChanged(scenario)
  return { status: 200, body: scenario }
}

function reset(request: MockRequest): MockReply {
  const scenario = editable(request)
  if (isReply(scenario)) return scenario
  scenario.parameters = baseline().parameters
  markChanged(scenario)
  return { status: 200, body: scenario }
}

function recalculate(request: MockRequest): MockReply {
  const scenario = find(request.params.scenarioId)
  return scenario ? { status: 200, body: scenario.currentRun } : { status: 404, body: 'Scenario not found.' }
}

function detail(request: MockRequest): MockReply {
  const scenario = find(request.params.scenarioId)
  return scenario ? { status: 200, body: scenario } : { status: 404, body: 'Scenario not found.' }
}

export const scenarioRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/compliance/scenarios', roles: ['training'], handle: () => ({ status: 200, body: all() }) },
  { method: 'POST', pattern: '/api/compliance/scenarios', roles: ['training'], handle: create },
  { method: 'GET', pattern: '/api/compliance/scenarios/:scenarioId', roles: ['training'], handle: detail },
  { method: 'PUT', pattern: '/api/compliance/scenarios/:scenarioId/parameters', roles: ['training'], handle: updateParameters },
  { method: 'POST', pattern: '/api/compliance/scenarios/:scenarioId/reset', roles: ['training'], handle: reset },
  { method: 'POST', pattern: '/api/compliance/scenarios/:scenarioId/recalculate', roles: ['training'], handle: recalculate },
]
