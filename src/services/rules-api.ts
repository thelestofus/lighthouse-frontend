import { apiJson } from './api'
import type { ScenarioParametersWire, ScenarioWire } from './types/compliance-api'
import type { RuleParameter, RulesData } from './types/training-ops'

const BASE = '/api/compliance/scenarios'
const BASELINE = 'BASELINE'
const COPY_NAME = 'Test copy'
const NOTIFICATIONS = { label: 'Notifications', options: ['When a status changes', 'Once a day'], value: 'When a status changes' }

interface ParameterSpec {
  id: string
  label: string
  field: keyof ScenarioParametersWire
  unit: RuleParameter['unit']
}

const PARAMETER_SPECS: readonly ParameterSpec[] = [
  { id: 'pp0', label: 'Short or long course boundary', field: 'shortCourseMaxHours', unit: 'hours' },
  { id: 'pp1', label: 'Warning window, short courses', field: 'trainingWarningDaysShort', unit: 'days' },
  { id: 'pp2', label: 'Warning window, long courses', field: 'trainingWarningDaysLong', unit: 'days' },
  { id: 'pp3', label: 'Certification window', field: 'certificationWarningDays', unit: 'days' },
]

export function mapScenario(scenario: ScenarioWire, employeeRate: number): RulesData {
  const { parameters } = scenario
  return {
    referenceDates: [parameters.referenceDate],
    initial: { dateIndex: 0, savedDateIndex: 0 },
    parameters: PARAMETER_SPECS.map((spec) => ({ id: spec.id, label: spec.label, value: Number(parameters[spec.field]), unit: spec.unit })),
    notification: NOTIFICATIONS,
    previews: [
      {
        date: parameters.referenceDate,
        comparedWith: null,
        becomeAtRisk: 0,
        becomeNonCompliant: 0,
        peopleToAtRisk: 0,
        employeeRate,
        affected: [],
        moreAffected: 0,
        evidence: null,
      },
    ],
  }
}

interface ScenarioWithRun extends ScenarioWire {
  currentRun: { rates: { employee: { value: number } } } | null
}

function workingScenario(scenarios: readonly ScenarioWithRun[]): ScenarioWithRun | undefined {
  return scenarios.find((scenario) => scenario.kind !== BASELINE) ?? scenarios[0]
}

export async function fetchRules(): Promise<RulesData> {
  const scenario = workingScenario(await apiJson<ScenarioWithRun[]>(BASE))
  if (!scenario) throw new Error('No scenario available')
  return mapScenario(scenario, scenario.currentRun?.rates.employee.value ?? 0)
}

export function parametersFromValues(current: ScenarioParametersWire, values: Readonly<Record<string, number>>): ScenarioParametersWire {
  const next = { ...current }
  for (const spec of PARAMETER_SPECS) {
    const value = values[spec.id]
    if (value !== undefined) Object.assign(next, { [spec.field]: value })
  }
  return next
}

async function simulationCopy(): Promise<ScenarioWithRun> {
  const scenarios = await apiJson<ScenarioWithRun[]>(BASE)
  const existing = scenarios.find((scenario) => scenario.kind !== BASELINE)
  if (existing) return existing
  return apiJson<ScenarioWithRun>(BASE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: COPY_NAME }) })
}

function recalculate(scenarioId: string): Promise<unknown> {
  return apiJson(`${BASE}/${scenarioId}/recalculate`, { method: 'POST' })
}

export async function saveScenarioParameters(values: Readonly<Record<string, number>>): Promise<void> {
  const copy = await simulationCopy()
  await apiJson(`${BASE}/${copy.id}/parameters`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parametersFromValues(copy.parameters, values)),
  })
  await recalculate(copy.id)
}

export async function resetScenarioParameters(): Promise<void> {
  const scenarios = await apiJson<ScenarioWithRun[]>(BASE)
  const copy = scenarios.find((scenario) => scenario.kind !== BASELINE)
  if (!copy) return
  await apiJson(`${BASE}/${copy.id}/reset`, { method: 'POST' })
  await recalculate(copy.id)
}
