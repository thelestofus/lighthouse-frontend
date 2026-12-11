import { fromFixture } from './client'
import type { AssistantView } from './types/employee-learning'

export function getAssistant(): Promise<AssistantView> {
  return fromFixture<AssistantView>(() => import('./fixtures/employee/assistant.json') as Promise<{ default: AssistantView }>)
}
