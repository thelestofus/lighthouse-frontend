import type { ApiAssistantAnswer, AskReply } from './ask'

export interface ApiConversationSummary {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface ApiConversationTurn {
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
  sequence: number
  question: string
  reply: AskReply
}
