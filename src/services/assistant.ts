import { loadData } from './client'
import type { AssistantView } from './types/employee-learning'

export function getAssistant(): Promise<AssistantView> {
  return loadData<AssistantView>('employee/assistant')
}
