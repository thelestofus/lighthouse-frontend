import { apiFetch, apiJson } from './api'
import type { NotificationSettingsWire, TransitionFrequency } from './types/learning-api'

const PATH = '/api/learning/notification-settings'

export function fetchNotificationSettings(): Promise<NotificationSettingsWire> {
  return apiJson<NotificationSettingsWire>(PATH)
}

export async function saveTransitionFrequency(transitionFrequency: TransitionFrequency): Promise<void> {
  await apiFetch(PATH, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transitionFrequency }) })
}

export async function resetNotificationSettings(): Promise<void> {
  await apiFetch(`${PATH}/reset`, { method: 'POST' })
}
