import { apiJson } from './api'
import { replyFromApi } from './ask'
import type { ApiConversation, ApiConversationSummary, ConversationSummary, ConversationTurn } from './types/assistant-conversations'
import type { ApiPage } from './types/learning-api'

const PAGE_SIZE = 20

export async function listConversations(): Promise<ConversationSummary[]> {
  const page = await apiJson<ApiPage<ApiConversationSummary>>(`/api/learning/assistant/conversations?page=0&size=${PAGE_SIZE}`)
  const newestFirst = [...page.items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return newestFirst.map((item) => ({ id: item.id, title: item.title, updatedAt: item.updatedAt }))
}

export async function getConversationTurns(id: string): Promise<ConversationTurn[]> {
  const conversation = await apiJson<ApiConversation>(`/api/learning/assistant/conversations/${encodeURIComponent(id)}`)
  return conversation.turns.map((turn) => ({ sequence: turn.sequence, question: turn.question, reply: replyFromApi(turn.answer) }))
}
