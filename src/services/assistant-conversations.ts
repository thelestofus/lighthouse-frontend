import { ApiError, apiJson } from './api'
import { replyFromApi } from './ask'
import type { ApiConversation, ApiConversationSummary, ApiConversationTurn, ConversationReport, ConversationSummary, ConversationTurn } from './types/assistant-conversations'
import type { ApiPage } from './types/learning-api'

const PAGE_SIZE = 20

function turnOf(turn: ApiConversationTurn): ConversationTurn {
  return { id: turn.id ?? null, sequence: turn.sequence, question: turn.question, reply: replyFromApi(turn.answer), askedAt: turn.askedAt }
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const page = await apiJson<ApiPage<ApiConversationSummary>>(`/api/learning/assistant/conversations?page=0&size=${PAGE_SIZE}`)
  const newestFirst = [...page.items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return newestFirst.map((item) => ({ id: item.id, title: item.title, updatedAt: item.updatedAt }))
}

function conversationOf(id: string): Promise<ApiConversation> {
  return apiJson<ApiConversation>(`/api/learning/assistant/conversations/${encodeURIComponent(id)}`)
}

export async function getConversationTurns(id: string): Promise<ConversationTurn[]> {
  const conversation = await conversationOf(id)
  return conversation.turns.map(turnOf)
}

export async function getConversationReport(conversationId: string, turnId: string): Promise<ConversationReport | null> {
  try {
    const conversation = await conversationOf(conversationId)
    const turn = conversation.turns.find((candidate) => candidate.id === turnId)
    return turn ? { title: conversation.title, turn: turnOf(turn) } : null
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}
