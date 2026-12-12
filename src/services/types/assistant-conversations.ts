import type { ApiAssistantAnswer, AskReply } from './ask'

export interface ApiConversationSummary {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface ApiConversationTurn {
  id?: string
  sequence: number
  question: string
  answer: ApiAssistantAnswer
  askedAt: string
}

export interface ApiConversation extends ApiConversationSummary {
  turns: ApiConversationTurn[]
}

export interface ConversationSummary {
  id: string
  title: string
  updatedAt: string
}

export interface ConversationTurn {
  id: string | null
  sequence: number
  question: string
  reply: AskReply
  askedAt: string
}

export interface ConversationReport {
  title: string
  turn: ConversationTurn
}
