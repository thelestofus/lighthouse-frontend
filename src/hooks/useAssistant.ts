import { getAssistant } from '../services/assistant'
import { useResource } from './useResource'

export function useAssistant() {
  return useResource(getAssistant, 'assistant')
}
