import { getConversationReport } from '../services/assistant-conversations'
import { useResource } from './useResource'

export function useAnswerReport(conversationId: string, turnId: string) {
  return useResource(() => getConversationReport(conversationId, turnId), `answer-report:${conversationId}:${turnId}`)
}
