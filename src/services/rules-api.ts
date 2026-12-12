import { fetchNotificationSettings, resetNotificationSettings, saveTransitionFrequency } from './notification-settings-api'
import { createScenario, fetchScenarios, recalculateScenario, resetScenario, updateScenarioParameters } from './scenarios-api'
import { selectScenario, selectedScenarioId } from './scenario-selection'
import type { ScenarioParametersWire, ScenarioWire } from './types/compliance-api'
import type { NotificationSettingsWire, TransitionFrequency } from './types/learning-api'
import type { RuleParameter, RulesData, ScenarioSubmission } from './types/training-ops'

const COPY_NAME = 'Test copy'
const NOTIFICATIONS_LABEL = 'Notifications'

const FREQUENCY_OPTIONS: Record<TransitionFrequency, string> = {
  IMMEDIATE: 'When a status changes',
  DAILY: 'Once a day',
}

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

function frequencyOf(option: string): TransitionFrequency {
  const found = (Object.keys(FREQUENCY_OPTIONS) as TransitionFrequency[]).find((frequency) => FREQUENCY_OPTIONS[frequency] === option)
  if (!found) throw new Error(`Unknown notification option ${option}`)
  return found
}

function parameterValues(parameters: ScenarioParametersWire): number[] {
  return PARAMETER_SPECS.map((spec) => Number(parameters[spec.field]))
}

export function mapScenario(scenario: ScenarioWire, baseline: ScenarioWire, settings: NotificationSettingsWire, simulations: readonly ScenarioWire[]): RulesData {
  const { parameters } = scenario
  const values = parameterValues(parameters)
  return {
    referenceDates: [parameters.referenceDate],
    initial: { dateIndex: 0, savedDateIndex: 0 },
    parameters: PARAMETER_SPECS.map((spec, index) => ({ id: spec.id, label: spec.label, value: values[index], unit: spec.unit })),
    notification: {
      label: NOTIFICATIONS_LABEL,
      options: Object.values(FREQUENCY_OPTIONS),
      value: FREQUENCY_OPTIONS[settings.transitionFrequency],
      changedBy: settings.changedBy,
      changedAt: settings.changedAt,
    },
    previews: [
      {
        date: parameters.referenceDate,
        comparedWith: null,
        becomeAtRisk: 0,
        becomeNonCompliant: 0,
        peopleToAtRisk: 0,
        employeeRate: scenario.currentRun?.rates.employee.value ?? 0,
        affected: [],
        moreAffected: 0,
        evidence: null,
      },
    ],
    scenario: {
      id: scenario.kind === 'BASELINE' ? null : scenario.id,
      name: scenario.name,
      editable: scenario.kind !== 'BASELINE',
      changedBy: scenario.parametersChangedBy,
      changedAt: scenario.parametersChangedAt,
    },
    scenarios: simulations.map((simulation) => ({ id: simulation.id, name: simulation.name })),
    defaults: {
      referenceDate: baseline.parameters.referenceDate,
      values: parameterValues(baseline.parameters),
      notification: FREQUENCY_OPTIONS[settings.defaultTransitionFrequency],
    },
  }
}

export async function fetchRules(): Promise<RulesData> {
  const [scenarios, settings] = await Promise.all([fetchScenarios(), fetchNotificationSettings()])
  const baseline = scenarios.find((scenario) => scenario.kind === 'BASELINE')
  if (!baseline) throw new Error('No baseline scenario available')
  const selected = scenarios.find((scenario) => scenario.id === selectedScenarioId()) ?? baseline
  return mapScenario(selected, baseline, settings, scenarios.filter((scenario) => scenario.kind === 'SIMULATION'))
}

export function parametersFromValues(current: ScenarioParametersWire, values: Readonly<Record<string, number>>): ScenarioParametersWire {
  const next = { ...current }
  for (const spec of PARAMETER_SPECS) {
    const value = values[spec.id]
    if (value !== undefined) Object.assign(next, { [spec.field]: value })
  }
  return next
}

async function currentParameters(scenarioId: string): Promise<ScenarioParametersWire> {
  const found = (await fetchScenarios()).find((scenario) => scenario.id === scenarioId)
  if (!found) throw new Error('The test copy no longer exists')
  return found.parameters
}

export async function saveScenarioRules(submission: ScenarioSubmission): Promise<void> {
  const { scenarioId } = submission
  if (scenarioId === null) throw new Error('The baseline cannot be changed')
  const current = await currentParameters(scenarioId)
  const parameters = { ...parametersFromValues(current, submission.values), referenceDate: submission.referenceDate }
  await updateScenarioParameters(scenarioId, parameters)
  await recalculateScenario(scenarioId)
}

export function saveNotificationOption(option: string): Promise<void> {
  return saveTransitionFrequency(frequencyOf(option))
}

export async function resetRules(scenarioId: string | null): Promise<void> {
  if (scenarioId !== null) {
    await resetScenario(scenarioId)
    await recalculateScenario(scenarioId)
  }
  await resetNotificationSettings()
}

export async function createTestCopy(): Promise<void> {
  const simulations = (await fetchScenarios()).filter((scenario) => scenario.kind === 'SIMULATION')
  const created = await createScenario(`${COPY_NAME} ${simulations.length + 1}`)
  selectScenario(created.id)
}
