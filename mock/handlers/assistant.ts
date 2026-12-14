import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { sharedRequests } from './finance.ts'
import type { Stage } from './learning-requests.ts'
import { reminderProposal } from './reminders.ts'

const MAX_QUESTION = 2000
const SLOW_MS = 4000
const BUSY_RETRY_SECONDS = 5
const MAX_TITLE = 60
const MAX_DECISION_ROWS = 5
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

const ROLES = ['employee', 'manager', 'training', 'finance']

const ROLE_STAGE: Record<string, Stage> = { manager: 'MANAGER', training: 'TRAINING', finance: 'FINANCE' }

const ANSWERS: Record<string, string> = {
  employee: 'You have 3 overdue trainings.\nThe three shortest ones take 1 h 05 min together.',
  manager: '3 of your direct reports have courses due by 2026-12-18.\nGoncalo Gomes, Raquel Esteves and Leonor Iglesias each have 2 open courses.',
  training: '7 requests are waiting for Training.\nThe oldest one has waited since 2026-12-01.',
  finance: '2 paid requests are waiting for Finance.\nBoth reached Finance after Training approved them.',
}

interface AskCommand {
  question: string
  conversationId: string | null
  scenarioId: string | null
}

interface MockTurn {
  sequence: number
  question: string
  answer: unknown
  askedAt: string
}

interface MockConversation {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  turns: MockTurn[]
}

function commandOf(body: Buffer): AskCommand | null {
  try {
    const value: unknown = JSON.parse(body.toString('utf8'))
    if (typeof value !== 'object' || value === null || !('question' in value) || typeof value.question !== 'string') return null
    const question = value.question.trim()
    if (question.length === 0 || question.length > MAX_QUESTION) return null
    const conversationId = 'conversationId' in value && typeof value.conversationId === 'string' ? value.conversationId : null
    const scenarioId = 'scenarioId' in value && typeof value.scenarioId === 'string' ? value.scenarioId : null
    return { question, conversationId, scenarioId }
  } catch {
    return null
  }
}

function answerOf(role: string, question: string): Record<string, unknown> {
  const body = {
    investigationId: crypto.randomUUID(),
    mode: 'deterministic',
    answer: ANSWERS[role],
    evidence: [{ label: 'Obligations on the reference date', view: 'obligations', rowIds: ['row-1'], sourceRefs: ['HR_Extract.csv:12'] }],
    dataAsOf: '2026-12-10T00:00:00Z',
    toolCalls: [],
    usage: null,
  }
  return { ...body, proposal: proposalOf(role, question) }
}

function decisionsProposal(role: string) {
  const stage = ROLE_STAGE[role]
  const requests = sharedRequests
    .filter((item) => item.state === 'PENDING' && item.stage === stage)
    .slice(0, MAX_DECISION_ROWS)
    .map((item) => ({ requestId: item.id, personName: item.person, courseTitle: item.course, costEur: item.costEur, stage, version: item.version }))
  return requests.length > 0 ? { type: 'REQUEST_DECISIONS', stage, requests } : undefined
}

function proposalOf(role: string, question: string): unknown {
  if (role === 'manager' && /remind/i.test(question)) return reminderProposal()
  return /approve|aprova|pending|pendente/i.test(question) && role in ROLE_STAGE ? decisionsProposal(role) : undefined
}

function titleOf(question: string): string {
  return question.length > MAX_TITLE ? `${question.slice(0, MAX_TITLE - 1)}…` : question
}

function pageOf(items: MockConversation[], request: MockRequest): MockReply {
  const size = Math.min(Math.max(Number(request.url.searchParams.get('size') ?? DEFAULT_PAGE_SIZE), 1), MAX_PAGE_SIZE)
  const index = Math.max(Number(request.url.searchParams.get('page') ?? 0), 0)
  const newestFirst = [...items].reverse()
  const summaries = newestFirst.slice(index * size, (index + 1) * size).map(({ id, title, createdAt, updatedAt }) => ({ id, title, createdAt, updatedAt }))
  return { status: 200, body: { items: summaries, page: index, size, totalItems: items.length, totalPages: Math.ceil(items.length / size) } }
}

function routesOf(role: string): MockRoute[] {
  const conversations = new Map<string, MockConversation>()
  const pending = new Map<string, () => void>()

  const cancel = (request: MockRequest): MockReply => {
    pending.get(request.params.id ?? '')?.()
    return { status: 204 }
  }

  const remember = (command: AskCommand, answer: unknown): string => {
    const now = new Date().toISOString()
    const existing = command.conversationId === null ? undefined : conversations.get(command.conversationId)
    const conversation = existing ?? { id: crypto.randomUUID(), title: titleOf(command.question), createdAt: now, updatedAt: now, turns: [] }
    conversation.turns.push({ sequence: conversation.turns.length + 1, question: command.question, answer, askedAt: now })
    conversation.updatedAt = now
    conversations.delete(conversation.id)
    conversations.set(conversation.id, conversation)
    return conversation.id
  }

  const ask = async (request: MockRequest): Promise<MockReply> => {
    const command = commandOf(request.body)
    if (!command) return { status: 400, body: 'The question is invalid.' }
    if (command.scenarioId !== null && role !== 'training') return { status: 403, body: 'Only Training can ask about a test copy.' }
    if (command.conversationId !== null && !conversations.has(command.conversationId)) return { status: 404, body: 'Conversation not found.' }
    if (/\bbusy\b/i.test(command.question)) return { status: 429, body: 'The assistant is busy. Try again later.', headers: { 'Retry-After': String(BUSY_RETRY_SECONDS) } }
    if (/\bunavailable\b/i.test(command.question)) return { status: 503, body: 'The assistant is not available right now.' }
    if (/\bslow\b/i.test(command.question)) {
      const cancelled = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), SLOW_MS)
        pending.set(request.correlationId, () => {
          clearTimeout(timer)
          resolve(true)
        })
      })
      pending.delete(request.correlationId)
      if (cancelled) return { status: 204 }
    }
    const answer = answerOf(role, command.question)
    return { status: 200, body: { ...answer, conversationId: remember(command, answer) } }
  }

  const list = (request: MockRequest): MockReply => pageOf([...conversations.values()], request)

  const read = (request: MockRequest): MockReply => {
    const conversation = conversations.get(request.params.id ?? '')
    return conversation ? { status: 200, body: conversation } : { status: 404, body: 'Conversation not found.' }
  }

  return [
    { method: 'POST', pattern: '/api/learning/assistant/questions/:id/cancel', roles: [role], handle: cancel },
    { method: 'POST', pattern: '/api/learning/assistant/questions', roles: [role], handle: ask },
    { method: 'GET', pattern: '/api/learning/assistant/conversations', roles: [role], handle: list },
    { method: 'GET', pattern: '/api/learning/assistant/conversations/:id', roles: [role], handle: read },
  ]
}

export const assistantRoutes: MockRoute[] = ROLES.flatMap(routesOf)
