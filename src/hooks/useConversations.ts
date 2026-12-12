import { listConversations } from '../services/assistant-conversations'
import { useResource } from './useResource'

export function useConversations() {
  return useResource(listConversations, 'assistant-conversations')
}
