import { dataSource, loadData } from './client'
import { resetNotificationSettings } from './notification-settings-api'
import { createTestCopy, fetchRules, resetRules, saveNotificationOption, saveScenarioRules } from './rules-api'
import type { RulesData, ScenarioSubmission } from './types/training-ops'

export function getRules(): Promise<RulesData> {
  return dataSource() === 'api' ? fetchRules() : loadData<RulesData>('training/rules')
}

export function saveRules(submission: ScenarioSubmission): Promise<void> {
  return dataSource() === 'api' ? saveScenarioRules(submission) : Promise.resolve()
}

export function saveNotification(option: string): Promise<void> {
  return dataSource() === 'api' ? saveNotificationOption(option) : Promise.resolve()
}

export function restoreRules(scenarioId: string | null): Promise<void> {
  return dataSource() === 'api' ? resetRules(scenarioId) : Promise.resolve()
}

export function restoreNotification(): Promise<void> {
  return dataSource() === 'api' ? resetNotificationSettings() : Promise.resolve()
}

export function addTestCopy(): Promise<void> {
  return dataSource() === 'api' ? createTestCopy() : Promise.resolve()
}

export function isWholeNumberText(text: string): boolean {
  return /^\d+$/.test(text)
}
