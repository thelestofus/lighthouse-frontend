import { apiJson } from './api'
import { dataSource } from './client'
import { selectScenario, selectedScenarioId } from './scenario-selection'
import type { ScenarioParametersWire, ScenarioWire } from './types/compliance-api'

const BASE = '/api/compliance/scenarios'
const JSON_HEADERS = { 'Content-Type': 'application/json' }

export async function fetchScenarios(): Promise<ScenarioWire[]> {
  const scenarios = dataSource() === 'api' ? await apiJson<ScenarioWire[]>(BASE) : []
  const stored = selectedScenarioId()
  if (stored !== null && !scenarios.some((scenario) => scenario.id === stored)) selectScenario(null)
  return scenarios
}

export function createScenario(name: string): Promise<ScenarioWire> {
  return apiJson<ScenarioWire>(BASE, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ name }) })
}

export function updateScenarioParameters(id: string, parameters: ScenarioParametersWire): Promise<ScenarioWire> {
  return apiJson<ScenarioWire>(`${BASE}/${id}/parameters`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(parameters) })
}

export function resetScenario(id: string): Promise<ScenarioWire> {
  return apiJson<ScenarioWire>(`${BASE}/${id}/reset`, { method: 'POST' })
}

export function recalculateScenario(id: string): Promise<unknown> {
  return apiJson(`${BASE}/${id}/recalculate`, { method: 'POST' })
}
