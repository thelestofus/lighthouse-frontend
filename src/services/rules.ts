import { dataSource, loadData } from './client'
import { fetchRules, resetScenarioParameters, saveScenarioParameters } from './rules-api'
import type { RulesData } from './types/training-ops'

export function getRules(): Promise<RulesData> {
  return dataSource() === 'api' ? fetchRules() : loadData<RulesData>('training/rules')
}

export function saveRules(values: Readonly<Record<string, number>>): Promise<void> {
  return dataSource() === 'api' ? saveScenarioParameters(values) : Promise.resolve()
}

export function restoreRules(): Promise<void> {
  return dataSource() === 'api' ? resetScenarioParameters() : Promise.resolve()
}

export function isWholeNumberText(text: string): boolean {
  return /^\d+$/.test(text)
}
